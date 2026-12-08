package com.smartcal.app.services

import android.content.Context
import android.content.Intent
import android.net.Uri
import com.smartcal.app.di.IoDispatcher
import com.smartcal.app.utils.AppLogger
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.*

@Singleton
class UpdateCheckService @Inject constructor(
    @IoDispatcher private val ioDispatcher: CoroutineDispatcher
) {
    
    private val GITHUB_REPO = "Siavicii/SmartCalender-Android"
    
    data class UpdateInfo(
        val hasUpdate: Boolean,
        val latestVersion: String,
        val currentVersion: String,
        val downloadUrl: String,
        val error: String? = null
    )
    
    suspend fun checkForUpdate(context: Context, manual: Boolean = false): UpdateInfo = withContext(ioDispatcher) {
        var conn: HttpURLConnection? = null
        try {
            val url = URL("https://api.github.com/repos/$GITHUB_REPO/releases/latest")
            conn = (url.openConnection() as HttpURLConnection).apply {
                connectTimeout = 4000
                readTimeout = 4000
                requestMethod = "GET"
                setRequestProperty("Accept", "application/vnd.github+json")
                setRequestProperty("User-Agent", "SmartCalender-Android")
            }
            
            if (conn.responseCode != 200) {
                return@withContext UpdateInfo(
                    hasUpdate = false,
                    latestVersion = "",
                    currentVersion = getCurrentVersion(context),
                    downloadUrl = "",
                    error = "HTTP ${conn.responseCode}"
                )
            }
            
            val response = conn.inputStream.bufferedReader().use { it.readText() }
            val json = JSONObject(response)
            val latestTag = json.optString("tag_name", "").removePrefix("v").trim()
            val assets = json.optJSONArray("assets")
            
            var apkUrl = json.optString("html_url", "")
            if (assets != null) {
                for (i in 0 until assets.length()) {
                    val asset = assets.getJSONObject(i)
                    if (asset.optString("name").endsWith(".apk")) {
                        apkUrl = asset.optString("browser_download_url", apkUrl)
                        break
                    }
                }
            }
            
            val currentVer = getCurrentVersion(context)
            val hasUpdate = latestTag.isNotEmpty() && isNewerVersion(latestTag, currentVer) && apkUrl.isNotEmpty()
            
            UpdateInfo(
                hasUpdate = hasUpdate,
                latestVersion = latestTag,
                currentVersion = currentVer,
                downloadUrl = apkUrl
            )
        } catch (e: Exception) {
            AppLogger.logError(e, "UpdateCheckService.checkForUpdate")
            UpdateInfo(
                hasUpdate = false,
                latestVersion = "",
                currentVersion = getCurrentVersion(context),
                downloadUrl = "",
                error = e.message
            )
        } finally {
            try { conn?.disconnect() } catch (_: Exception) {}
        }
    }
    
    private fun getCurrentVersion(context: Context): String {
        return try {
            context.packageManager.getPackageInfo(context.packageName, 0).versionName ?: "0"
        } catch (e: Exception) {
            "0"
        }
    }
    
    private fun isNewerVersion(latest: String, current: String): Boolean {
        val lParts = latest.split(".").map { it.filter(Char::isDigit).toIntOrNull() ?: 0 }
        val cParts = current.split(".").map { it.filter(Char::isDigit).toIntOrNull() ?: 0 }
        val maxLen = maxOf(lParts.size, cParts.size)
        for (i in 0 until maxLen) {
            val l = lParts.getOrElse(i) { 0 }
            val c = cParts.getOrElse(i) { 0 }
            if (l > c) return true
            if (l < c) return false
        }
        return false
    }
    
    fun openDownloadPage(context: Context, downloadUrl: String) {
        try {
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(downloadUrl)).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
        } catch (e: Exception) {
            AppLogger.logError(e, "UpdateCheckService.openDownloadPage")
        }
    }
}
