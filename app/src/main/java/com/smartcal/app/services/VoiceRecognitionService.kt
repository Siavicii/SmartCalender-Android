package com.smartcal.app.services

import android.Manifest
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.speech.RecognizerIntent
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import com.smartcal.app.utils.AppLogger
import org.json.JSONObject
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class VoiceRecognitionService @Inject constructor() {
    
    private var pendingTargetId: String = ""
    private var pendingLangCode: String = "fa"
    
    companion object {
        const val REQUEST_CODE = 3001
    }
    
    fun hasPermission(context: Context): Boolean {
        return ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.RECORD_AUDIO
        ) == PackageManager.PERMISSION_GRANTED
    }
    
    fun requestPermission(activity: Activity, targetId: String, langCode: String) {
        pendingTargetId = targetId
        pendingLangCode = langCode
        ActivityCompat.requestPermissions(
            activity,
            arrayOf(Manifest.permission.RECORD_AUDIO),
            REQUEST_CODE
        )
    }
    
    fun startRecognition(activity: Activity, targetId: String, langCode: String): Boolean {
        return try {
            pendingTargetId = targetId
            pendingLangCode = langCode
            
            val bcp47 = when (langCode) {
                "ku" -> "ckb-IQ"
                "en" -> "en-US"
                else -> "fa-IR"
            }
            
            val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, bcp47)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, bcp47)
                putExtra(RecognizerIntent.EXTRA_ONLY_RETURN_LANGUAGE_PREFERENCE, false)
                putExtra(
                    RecognizerIntent.EXTRA_PROMPT,
                    when (langCode) {
                        "ku" -> "بە دەنگ قسە بکە..."
                        "en" -> "Speak your note..."
                        else -> "صحبت کنید تا به متن تبدیل شود..."
                    }
                )
            }
            
            if (intent.resolveActivity(activity.packageManager) != null) {
                activity.startActivityForResult(intent, REQUEST_CODE)
                true
            } else {
                AppLogger.e("VoiceRecognitionService", "No recognizer app available")
                false
            }
        } catch (e: Exception) {
            AppLogger.logError(e, "VoiceRecognitionService.startRecognition")
            false
        }
    }
    
    fun handleResult(resultCode: Int, data: Intent?): Pair<String, String?> {
        val targetId = pendingTargetId
        pendingTargetId = ""
        
        if (resultCode == Activity.RESULT_OK && data != null) {
            val matches = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)
            val spoken = matches?.firstOrNull()?.trim()
            if (!spoken.isNullOrEmpty() && targetId.isNotEmpty()) {
                return targetId to spoken
            }
        }
        
        return targetId to null
    }
    
    fun getPendingTargetId(): String = pendingTargetId
    fun getPendingLangCode(): String = pendingLangCode
    
    fun clearPending() {
        pendingTargetId = ""
        pendingLangCode = "fa"
    }
}
