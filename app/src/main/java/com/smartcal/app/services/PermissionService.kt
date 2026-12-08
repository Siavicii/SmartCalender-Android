package com.smartcal.app.services

import android.Manifest
import android.app.Activity
import android.content.Context
import android.content.pm.PackageManager
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import com.smartcal.app.utils.AppLogger
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class PermissionService @Inject constructor() {
    
    companion object {
        const val REQUEST_CODE_GENERAL = 1001
    }
    
    sealed class PermissionResult {
        object Granted : PermissionResult()
        object Denied : PermissionResult()
        object PermanentlyDenied : PermissionResult()
    }
    
    fun hasPermission(context: Context, permission: String): Boolean {
        return ContextCompat.checkSelfPermission(context, permission) == PackageManager.PERMISSION_GRANTED
    }
    
    fun hasAllPermissions(context: Context, permissions: Array<String>): Boolean {
        return permissions.all { hasPermission(context, it) }
    }
    
    fun requestPermission(activity: Activity, permission: String, requestCode: Int = REQUEST_CODE_GENERAL) {
        if (!hasPermission(activity, permission)) {
            ActivityCompat.requestPermissions(activity, arrayOf(permission), requestCode)
        }
    }
    
    fun requestPermissions(activity: Activity, permissions: Array<String>, requestCode: Int = REQUEST_CODE_GENERAL) {
        val needed = permissions.filter { !hasPermission(activity, it) }.toTypedArray()
        if (needed.isNotEmpty()) {
            ActivityCompat.requestPermissions(activity, needed, requestCode)
        }
    }
    
    fun handleRequestResult(permissions: Array<String>, grantResults: IntArray): Map<String, PermissionResult> {
        val results = mutableMapOf<String, PermissionResult>()
        
        for (i in permissions.indices) {
            if (i >= grantResults.size) {
                results[permissions[i]] = PermissionResult.Denied
                continue
            }
            
            results[permissions[i]] = when (grantResults[i]) {
                PackageManager.PERMISSION_GRANTED -> PermissionResult.Granted
                else -> PermissionResult.Denied
            }
        }
        
        return results
    }
    
    fun getCriticalPermissions(): Array<String> {
        return arrayOf(
            Manifest.permission.ACCESS_FINE_LOCATION,
            Manifest.permission.RECORD_AUDIO,
            Manifest.permission.READ_CALENDAR,
            Manifest.permission.WRITE_CALENDAR,
            Manifest.permission.READ_EXTERNAL_STORAGE,
            Manifest.permission.WRITE_EXTERNAL_STORAGE
        )
    }
}
