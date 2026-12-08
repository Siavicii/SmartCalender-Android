package com.smartcal.app.services

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import com.smartcal.app.utils.AppLogger
import kotlinx.coroutines.suspendCancellableCoroutine
import javax.inject.Inject
import javax.inject.Singleton
import kotlin.coroutines.resume

@Singleton
class LocationService @Inject constructor() {
    
    companion object {
        const val REQUEST_CODE = 1012
        private const val CACHE_VALIDITY_MS = 120_000L
        private const val TIMEOUT_MS = 8000L
        private const val MAX_ACCURACY = 120f
    }
    
    fun hasPermission(context: Context): Boolean {
        val fine = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.ACCESS_FINE_LOCATION
        ) == android.content.pm.PackageManager.PERMISSION_GRANTED
        
        val coarse = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.ACCESS_COARSE_LOCATION
        ) == android.content.pm.PackageManager.PERMISSION_GRANTED
        
        return fine || coarse
    }
    
    fun requestPermission(activity: Activity) {
        ActivityCompat.requestPermissions(
            activity,
            arrayOf(
                Manifest.permission.ACCESS_FINE_LOCATION,
                Manifest.permission.ACCESS_COARSE_LOCATION
            ),
            REQUEST_CODE
        )
    }
    
    @SuppressLint("MissingPermission")
    suspend fun getCurrentLocation(context: Context): LocationResult = suspendCancellableCoroutine { continuation ->
        if (!hasPermission(context)) {
            continuation.resume(LocationResult.PermissionDenied)
            return@suspendCancellableCoroutine
        }
        
        try {
            val lm = context.getSystemService(Context.LOCATION_SERVICE) as? LocationManager
            if (lm == null) {
                continuation.resume(LocationResult.Error("LocationManager not available"))
                return@suspendCancellableCoroutine
            }
            
            // Get available providers
            val providers = mutableListOf<String>()
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && lm.isProviderEnabled(LocationManager.FUSED_PROVIDER)) {
                providers.add(LocationManager.FUSED_PROVIDER)
            }
            if (lm.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
                providers.add(LocationManager.GPS_PROVIDER)
            }
            if (lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) {
                providers.add(LocationManager.NETWORK_PROVIDER)
            }
            
            // Try cached location first
            val bestCached = getBestCachedLocation(lm)
            val nowMs = System.currentTimeMillis()
            
            if (bestCached != null && (nowMs - bestCached.time) < CACHE_VALIDITY_MS && bestCached.accuracy <= MAX_ACCURACY) {
                continuation.resume(LocationResult.Success(bestCached))
                return@suspendCancellableCoroutine
            }
            
            if (providers.isEmpty()) {
                if (bestCached != null) {
                    continuation.resume(LocationResult.Success(bestCached))
                } else {
                    continuation.resume(LocationResult.Error("No location providers available"))
                }
                return@suspendCancellableCoroutine
            }
            
            // Request fresh location
            var finished = false
            val handler = Handler(Looper.getMainLooper())
            val activeListeners = mutableListOf<LocationListener>()
            
            val finishOnce: (Location?) -> Unit = { loc ->
                if (!finished) {
                    finished = true
                    activeListeners.forEach { 
                        try { lm.removeUpdates(it) } catch (_: Exception) {}
                    }
                    activeListeners.clear()
                    
                    if (loc != null) {
                        continuation.resume(LocationResult.Success(loc))
                    } else if (bestCached != null) {
                        continuation.resume(LocationResult.Success(bestCached))
                    } else {
                        continuation.resume(LocationResult.Error("Failed to get location"))
                    }
                }
            }
            
            continuation.invokeOnCancellation {
                finishOnce(null)
            }
            
            val timeoutRun = Runnable { finishOnce(bestCached) }
            handler.postDelayed(timeoutRun, TIMEOUT_MS)
            
            for (prov in providers) {
                try {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                        lm.getCurrentLocation(prov, null, context.mainExecutor) { loc ->
                            if (loc != null && !finished) {
                                handler.removeCallbacks(timeoutRun)
                                finishOnce(loc)
                            }
                        }
                    } else {
                        val listener = object : LocationListener {
                            override fun onLocationChanged(loc: Location) {
                                handler.removeCallbacks(timeoutRun)
                                finishOnce(loc)
                            }
                            @Deprecated("Deprecated in Java")
                            override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
                            override fun onProviderEnabled(provider: String) {}
                            override fun onProviderDisabled(provider: String) {}
                        }
                        activeListeners.add(listener)
                        @Suppress("DEPRECATION")
                        lm.requestSingleUpdate(prov, listener, Looper.getMainLooper())
                    }
                } catch (e: Exception) {
                    AppLogger.logError(e, "LocationService.getCurrentLocation provider=$prov")
                }
            }
        } catch (e: Exception) {
            AppLogger.logError(e, "LocationService.getCurrentLocation")
            continuation.resume(LocationResult.Error(e.message ?: "Unknown error"))
        }
    }
    
    @SuppressLint("MissingPermission")
    private fun getBestCachedLocation(lm: LocationManager): Location? {
        var bestCached: Location? = null
        
        for (p in listOf(LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER)) {
            try {
                val l = lm.getLastKnownLocation(p)
                if (l != null) {
                    if (bestCached == null || l.time > bestCached.time) {
                        bestCached = l
                    }
                }
            } catch (_: Exception) {}
        }
        
        return bestCached
    }
    
    sealed class LocationResult {
        data class Success(val location: Location) : LocationResult()
        object PermissionDenied : LocationResult()
        data class Error(val message: String) : LocationResult()
    }
}
