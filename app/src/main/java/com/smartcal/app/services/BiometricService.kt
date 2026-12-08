package com.smartcal.app.services

import android.content.Context
import android.os.Build
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.fragment.app.FragmentActivity
import com.smartcal.app.utils.AppLogger
import java.util.concurrent.Executor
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
        return try {
            val biometricMgr = BiometricManager.from(context)
            when (biometricMgr.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG)) {
                BiometricManager.BIOMETRIC_SUCCESS -> true
                else -> false
            }
        } catch (e: Exception) {
            AppLogger.logError(e, "BiometricService.isBiometricAvailable")
            false
        }
    }
    
    fun authenticate(
        activity: FragmentActivity,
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
            
            val promptInfo = BiometricPrompt.PromptInfo.Builder()
                .setTitle(title)
                .setSubtitle(subtitle)
                .setNegativeButtonText(negativeText)
                .build()
            
            val biometricPrompt = BiometricPrompt(activity, object : BiometricPrompt.AuthenticationCallback() {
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
                    if (errorCode == BiometricPrompt.ERROR_USER_CANCELED ||
                        errorCode == BiometricPrompt.ERROR_NEGATIVE_BUTTON) {
                        callback(BiometricResult.Cancelled)
                    } else if (errorCode == BiometricPrompt.ERROR_NO_BIOMETRICS) {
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
