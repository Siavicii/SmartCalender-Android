package com.smartcal.app.ui.webview

import android.os.Handler
import android.os.Looper
import android.webkit.WebView
import com.smartcal.app.utils.AppLogger
import javax.inject.Inject
import javax.inject.Singleton

interface WebViewBridge {
    fun evaluateSafe(script: String, callback: ((String?) -> Unit)? = null)
    fun isInitialized(): Boolean
    fun setWebView(webView: WebView?)
}

@Singleton
class SafeWebViewBridge @Inject constructor() : WebViewBridge {
    
    private var webView: WebView? = null
    private val mainHandler = Handler(Looper.getMainLooper())
    
    override fun setWebView(webView: WebView?) {
        this.webView = webView
        AppLogger.d("SafeWebViewBridge", "WebView ${if (webView != null) "set" else "cleared"}")
    }
    
    override fun isInitialized(): Boolean {
        return webView != null
    }
    
    override fun evaluateSafe(script: String, callback: ((String?) -> Unit)?) {
        val wv = webView
        
        if (wv == null) {
            AppLogger.w("SafeWebViewBridge", "WebView not initialized, skipping: $script")
            callback?.invoke(null)
            return
        }
        
        // Ensure we're on the main thread
        if (Looper.myLooper() != Looper.getMainLooper()) {
            mainHandler.post {
                evaluateSafe(script, callback)
            }
            return
        }
        
        try {
            wv.evaluateJavascript(script) { result ->
                AppLogger.d("SafeWebViewBridge", "JS evaluated: $script -> $result")
                callback?.invoke(result)
            }
        } catch (e: Exception) {
            AppLogger.logError(e, "SafeWebViewBridge.evaluateSafe")
            callback?.invoke(null)
        }
    }
    
    fun evaluateSafeWithRetry(
        script: String, 
        maxRetries: Int = 3, 
        delayMs: Long = 100,
        callback: ((String?) -> Unit)? = null
    ) {
        var attempts = 0
        
        fun attemptEvaluation() {
            attempts++
            
            if (isInitialized()) {
                evaluateSafe(script, callback)
            } else if (attempts < maxRetries) {
                AppLogger.d("SafeWebViewBridge", "Retry $attempts/$maxRetries for: $script")
                mainHandler.postDelayed({ attemptEvaluation() }, delayMs * attempts)
            } else {
                AppLogger.w("SafeWebViewBridge", "Max retries reached for: $script")
                callback?.invoke(null)
            }
        }
        
        attemptEvaluation()
    }
}
