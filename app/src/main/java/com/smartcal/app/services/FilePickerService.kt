package com.smartcal.app.services

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Build
import com.smartcal.app.utils.AppLogger
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class FilePickerService @Inject constructor() {
    
    sealed class FilePickerResult {
        data class Success(val uri: Uri, val name: String) : FilePickerResult()
        object Cancelled : FilePickerResult()
        data class Error(val message: String) : FilePickerResult()
    }
    
    companion object {
        const val REQUEST_CODE_PICK_FILE = 3003
        const val REQUEST_CODE_SAVE_FILE = 3004
        const val REQUEST_CODE_OPEN_BACKUP = 3005
    }
    
    fun openFilePicker(activity: Activity, mimeType: String = "*/*", requestCode: Int = REQUEST_CODE_PICK_FILE) {
        try {
            val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                addCategory(Intent.CATEGORY_OPENABLE)
                type = mimeType
                flags = Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION
            }
            activity.startActivityForResult(intent, requestCode)
        } catch (e: Exception) {
            AppLogger.logError(e, "FilePickerService.openFilePicker")
        }
    }
    
    fun saveFile(activity: Activity, fileName: String, mimeType: String = "*/*", requestCode: Int = REQUEST_CODE_SAVE_FILE) {
        try {
            val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
                addCategory(Intent.CATEGORY_OPENABLE)
                type = mimeType
                putExtra(Intent.EXTRA_TITLE, fileName)
                flags = Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION
            }
            activity.startActivityForResult(intent, requestCode)
        } catch (e: Exception) {
            AppLogger.logError(e, "FilePickerService.saveFile")
        }
    }
    
    fun handlePickResult(requestCode: Int, resultCode: Int, data: Intent?): FilePickerResult {
        return try {
            if (resultCode != Activity.RESULT_OK) {
                return FilePickerResult.Cancelled
            }
            
            val uri = data?.data ?: return FilePickerResult.Error("No file selected")
            val fileName = getFileNameFromUri(uri) ?: uri.lastPathSegment ?: "file"
            
            FilePickerResult.Success(uri, fileName)
        } catch (e: Exception) {
            AppLogger.logError(e, "FilePickerService.handlePickResult")
            FilePickerResult.Error(e.message ?: "Unknown error")
        }
    }
    
    private fun getFileNameFromUri(uri: Uri): String? {
        return try {
            if (uri.scheme == "content") {
                null // Would need ContentResolver to get real name
            } else {
                uri.lastPathSegment
            }
        } catch (e: Exception) {
            null
        }
    }
}
