package com.smartcal.app.services

import android.app.Activity
import android.content.Context
import android.hardware.biometrics.BiometricManager
import android.hardware.biometrics.BiometricPrompt
import android.os.Build
import android.os.CancellationSignal
import androidx.annotation.RequiresApi
import com.smartcal.app.utils.AppLogger
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class BiometricService @Inject constructor() {
    
    sealed class BiometricResult {
        object Success : BiometricResult()
        object Failed : BiometricResult()
        object Cancelled : BiometricResult()
        object NotAvailable : BiometricResult()
        object NotEnrolled : BiometricResult()
        data class Error(val message: String) : BiometricResult()
    }
    
    fun isBiometricAvailable(context: Context): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return false
        
        return try {
            val biometricMgr = context.getSystemService(Context.BIOMETRIC_SERVICE) as? BiometricManager
            when (biometricMgr?.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG)) {
                BiometricManager.BIOMETRIC_SUCCESS -> true
                else -> false
            }
        } catch (e: Exception) {
            AppLogger.logError(e, "BiometricService.isBiometricAvailable")
            false
        }
    }
    
    @RequiresApi(Build.VERSION_CODES.Q)
    fun authenticate(
        activity: Activity,
        title: String = "تایید هویت",
        subtitle: String = "برای ادامه، هویت خود را تایید کنید",
        negativeText: String = "لغو",
        callback: (BiometricResult) -> Unit
    ) {
        try {
            if (!isBiometricAvailable(activity)) {
                callback(BiometricResult.NotAvailable)
                return
            }
            
            val promptInfo = BiometricPrompt.Builder(activity)
                .setTitle(title)
                .setSubtitle(subtitle)
                .setNegativeButton(negativeText, activity.mainExecutor) { _, _ ->
                    callback(BiometricResult.Cancelled)
                }
                .build()
            
            val biometricPrompt = BiometricPrompt(activity, activity.mainExecutor, object : BiometricPrompt.AuthenticationCallback() {
                override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                    super.onAuthenticationSucceeded(result)
                    callback(BiometricResult.Success)
                }
                
                override fun onAuthenticationFailed() {
                    super.onAuthenticationFailed()
                    callback(BiometricResult.Failed)
                }
                
                override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                    super.onAuthenticationError(errorCode, errString)
                    if (errorCode == BiometricPrompt.BIOMETRIC_ERROR_USER_CANCELED ||
                        errorCode == BiometricPrompt.BIOMETRIC_ERROR_NEGATIVE_BUTTON) {
                        callback(BiometricResult.Cancelled)
                    } else if (errorCode == BiometricPrompt.BIOMETRIC_ERROR_NO_BIOMETRICS) {
                        callback(BiometricResult.NotEnrolled)
                    } else {
                        callback(BiometricResult.Error(errString.toString()))
                    }
                }
            })
            
            biometricPrompt.authenticate(promptInfo)
        } catch (e: Exception) {
            AppLogger.logError(e, "BiometricService.authenticate")
            callback(BiometricResult.Error(e.message ?: "Unknown error"))
        }
    }
}
