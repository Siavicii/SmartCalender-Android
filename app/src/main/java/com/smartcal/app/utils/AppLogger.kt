package com.smartcal.app.utils

import android.util.Log

object AppLogger {
    private const val TAG = "SmartCal"
    
    fun d(tag: String = TAG, message: String) {
        Log.d(tag, message)
    }
    
    fun e(tag: String = TAG, message: String, throwable: Throwable? = null) {
        Log.e(tag, message, throwable)
    }
    
    fun i(tag: String = TAG, message: String) {
        Log.i(tag, message)
    }
    
    fun w(tag: String = TAG, message: String) {
        Log.w(tag, message)
    }
    
    fun logError(error: Exception, context: String) {
        e(message = "Error in $context: ${error.message}", throwable = error)
        // در production می‌تونید به Firebase Crashlytics یا Sentry ارسال کنید
    }
}
