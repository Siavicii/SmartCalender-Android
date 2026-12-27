package com.smartcal.app

import android.Manifest
import android.app.AlarmManager
import android.annotation.SuppressLint
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.Color
import android.app.Activity
import android.net.Uri
import android.speech.RecognizerIntent
import android.os.Build
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.webkit.GeolocationPermissions
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.appcompat.app.AppCompatDelegate
import androidx.core.app.ActivityCompat
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import androidx.core.graphics.drawable.IconCompat
import androidx.core.graphics.ColorUtils
import androidx.core.view.WindowCompat
import android.app.KeyguardManager
import android.hardware.biometrics.BiometricManager
import android.hardware.biometrics.BiometricPrompt
import android.os.CancellationSignal
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.HapticFeedbackConstants
import android.view.WindowManager
import androidx.activity.OnBackPressedCallback
import androidx.core.view.WindowInsetsControllerCompat
import androidx.webkit.WebViewAssetLoader
import org.json.JSONObject
import java.io.InputStream
import java.util.TimeZone
import org.json.JSONArray
import android.provider.CalendarContract
import android.content.ContentValues
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private val GITHUB_REPO = "Siavicii/SmartCalender-Android"
    private val CHANNEL_ID = "smartcal_status_date_channel"
    private val ALERT_CHANNEL_ID = "smartcal_alerts_channel"
    private val NOTIF_ID = 6201
    private var alertSeqId = 6300

    private val networkExecutor = Executors.newFixedThreadPool(4)
    private var pendingWebPermRequest: PermissionRequest? = null
    private var lastBarColor: Int = Color.parseColor("#F4F6FA")
    private var lastLightBg: Boolean = true

    companion object {
        private const val MAX_FETCH_CHARS = 2 * 1024 * 1024 // 2 MB cap to prevent OOM
        private val ALLOWED_FETCH_DOMAINS = listOf(
            "open-meteo.com",
            "airnow.tehran.ir",
            "airvisual.com",
            "waqi.info",
            "sensor.community",
            "bigdatacloud.net",
            "openstreetmap.org",
            "gold-api.com",
            "nobitex.ir",
            "tetherland.com",
            "wallex.ir",
            "tgju.org",
            "er-api.com",
            "nager.at",
            "ipapi.co",
            "ipwho.is",
            "github.com",
            "githubusercontent.com",
            "siavicii.github.io",
            "cdn.jsdelivr.net",
            "fonts.googleapis.com",
        )

        private fun isAllowedFetchUrl(urlString: String): Boolean {
            return try {
                val uri = Uri.parse(urlString)
                if (!"https".equals(uri.scheme, ignoreCase = true)) return false
                val host = (uri.host ?: return false).lowercase()
                ALLOWED_FETCH_DOMAINS.any { domain ->
                    host == domain || host.endsWith(".$domain")
                }
            } catch (_: Exception) {
                false
            }
        }

        private fun readBoundedText(stream: InputStream, maxChars: Int = MAX_FETCH_CHARS): String {
            return stream.bufferedReader(Charsets.UTF_8).use { reader ->
                val sb = StringBuilder()
                val buf = CharArray(8192)
                var total = 0
                while (total < maxChars) {
                    val toRead = minOf(buf.size, maxChars - total)
                    val n = reader.read(buf, 0, toRead)
                    if (n == -1) break
                    sb.append(buf, 0, n)
                    total += n
                }
                sb.toString()
            }
        }
    }

    private fun applySystemBars(colorInt: Int, lightBackground: Boolean) {
        lastBarColor = colorInt
        lastLightBg = lightBackground
        try {
            window.clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS)
            window.clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_NAVIGATION)
            window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS)
            window.statusBarColor = colorInt
            window.navigationBarColor = colorInt

            val ctrl = WindowInsetsControllerCompat(window, window.decorView)
            ctrl.isAppearanceLightStatusBars = lightBackground
            ctrl.isAppearanceLightNavigationBars = lightBackground

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                val mask = android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or
                    android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
                window.insetsController?.setSystemBarsAppearance(
                    if (lightBackground) mask else 0,
                    mask
                )
            } else {
                @Suppress("DEPRECATION")
                var flags = window.decorView.systemUiVisibility
                @Suppress("DEPRECATION")
                flags = if (lightBackground) {
                    flags or android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
                } else {
                    flags and android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR.inv()
                }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    @Suppress("DEPRECATION")
                    flags = if (lightBackground) {
                        flags or android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
                    } else {
                        flags and android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR.inv()
                    }
                }
                @Suppress("DEPRECATION")
                window.decorView.systemUiVisibility = flags
            }
        } catch (_: Exception) {}
    }

    private var hasRequestedStartupPerms = false
    private var isPageLoaded = false
    private var pendingWidgetAction: String? = null

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) {
            applySystemBars(lastBarColor, lastLightBg)
        }
    }

    private var isRequestingPermission = false
    private var pendingSpeechTargetId: String = ""
    private var pendingSpeechLang: String = "fa"
    private val REQ_PERM_VOICE_MIC = 2002
    private val REQ_PERM_WEB_AUDIO = 2003
    private val REQ_SPEECH_TO_TEXT = 3001
    private val REQ_DEVICE_AUTH = 3002
    private val REQ_FILE_CHOOSER = 3003
    private val REQ_SAVE_BACKUP_FILE = 3004
    private val REQ_OPEN_BACKUP_FILE = 3005
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var pendingSaveContent: String? = null
    private var userLeftApp = false
    private var lastPushedDarkState: Boolean? = null
    private val activeLocCleanups = mutableListOf<() -> Unit>()

    override fun onUserLeaveHint() {
        super.onUserLeaveHint()
        if (!isRequestingPermission) {
            userLeftApp = true
        }
    }

    override fun onStop() {
        super.onStop()
        // Only switch launcher activity-alias when user truly leaves the app (never during first launch or permission dialogs)
        if (!isChangingConfigurations && !isRequestingPermission) {
            userLeftApp = false
            try {
                IconUpdater.updateTodayIcon(this)
            } catch (_: Exception) {}
        }
    }

    @Suppress("DEPRECATION")
    private fun enableHighRefreshRate() {
        try {
            val disp = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                display
            } else {
                windowManager.defaultDisplay
            } ?: return
            val modes = disp.supportedModes
            if (modes.isNullOrEmpty()) return
            val curMode = disp.mode
            val sameResModes = modes.filter {
                it.physicalWidth == curMode.physicalWidth && it.physicalHeight == curMode.physicalHeight
            }
            val bestMode = (if (sameResModes.isNotEmpty()) sameResModes else modes.toList())
                .maxByOrNull { it.refreshRate } ?: return
            val lp = window.attributes
            if (lp.preferredDisplayModeId != bestMode.modeId || lp.preferredRefreshRate != bestMode.refreshRate) {
                lp.preferredDisplayModeId = bestMode.modeId
                lp.preferredRefreshRate = bestMode.refreshRate
                window.attributes = lp
            }
        } catch (_: Exception) {}
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM)
        super.onCreate(savedInstanceState)

        createNotificationChannel()
        WindowCompat.setDecorFitsSystemWindows(window, false)
        enableHighRefreshRate()
        val isNightNow = (resources.configuration.uiMode and android.content.res.Configuration.UI_MODE_NIGHT_MASK) == android.content.res.Configuration.UI_MODE_NIGHT_YES
        val defaultBootBg = if (isNightNow) Color.parseColor("#0F172A") else Color.parseColor("#F4F6FA")
        val iconPrefs = getSharedPreferences("smartcal_icon_prefs", Context.MODE_PRIVATE)
        val bootBgColor = if (iconPrefs.contains("boot_bg_color")) iconPrefs.getInt("boot_bg_color", defaultBootBg) else defaultBootBg
        val isLightBootBg = ColorUtils.calculateLuminance(bootBgColor) > 0.45
        window.decorView.setBackgroundColor(bootBgColor)
        applySystemBars(bootBgColor, isLightBootBg)
        webView = WebView(this).apply {
            setBackgroundColor(bootBgColor)
            setLayerType(android.view.View.LAYER_TYPE_HARDWARE, null)
        }
        // Edge-to-edge (SDK 35): keep web content clear of status bar / camera cutout
        val rootLayout = android.widget.FrameLayout(this).apply {
            setBackgroundColor(bootBgColor)
            addView(webView, android.widget.FrameLayout.LayoutParams(
                android.widget.FrameLayout.LayoutParams.MATCH_PARENT,
                android.widget.FrameLayout.LayoutParams.MATCH_PARENT
            ))
        }
        setContentView(rootLayout)
        androidx.core.view.ViewCompat.setOnApplyWindowInsetsListener(rootLayout) { v, insets ->
            val bars = insets.getInsets(
                androidx.core.view.WindowInsetsCompat.Type.systemBars() or
                androidx.core.view.WindowInsetsCompat.Type.displayCutout()
            )
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            insets
        }
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (this@MainActivity::webView.isInitialized && webView.canGoBack()) {
                    webView.goBack()
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                    isEnabled = true
                }
            }
        })

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = false
            allowContentAccess = true
            setGeolocationEnabled(true)
            cacheMode = WebSettings.LOAD_DEFAULT
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            mediaPlaybackRequiresUserGesture = false
        }

        webView.addJavascriptInterface(AndroidBridge(), "AndroidBridge")

        webView.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                isPageLoaded = true
                val queuedAct = pendingWidgetAction
                if (queuedAct != null) {
                    pendingWidgetAction = null
                    dispatchWidgetAction(queuedAct, 220L)
                }
            }

            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val uri = request?.url ?: return false
                val host = uri.host ?: ""
                if (host.equals("appassets.androidplatform.net", ignoreCase = true)) {
                    return false
                }
                if (uri.scheme !in listOf("https", "tel", "mailto")) return true
                return try {
                    val extIntent = Intent(Intent.ACTION_VIEW, uri).apply {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                    startActivity(extIntent)
                    true
                } catch (_: Exception) {
                    true
                }
            }

            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? {
                return assetLoader.shouldInterceptRequest(request.url)
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onGeolocationPermissionsShowPrompt(
                origin: String?,
                callback: GeolocationPermissions.Callback?
            ) {
                val allowedOrigin = origin != null && (
                    origin.startsWith("https://appassets.androidplatform.net") ||
                    origin.startsWith("file://")
                )
                val fine = ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                val coarse = ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
                callback?.invoke(origin, allowedOrigin && (fine || coarse), false)
            }

            override fun onPermissionRequest(request: PermissionRequest?) {
                if (request == null) return
                val wantsAudio = request.resources.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)
                if (wantsAudio && ContextCompat.checkSelfPermission(
                        this@MainActivity,
                        Manifest.permission.RECORD_AUDIO
                    ) != PackageManager.PERMISSION_GRANTED
                ) {
                    pendingWebPermRequest = request
                    isRequestingPermission = true
                    ActivityCompat.requestPermissions(
                        this@MainActivity,
                        arrayOf(Manifest.permission.RECORD_AUDIO),
                        REQ_PERM_WEB_AUDIO
                    )
                } else {
                    // Only audio capture, only from the app origin
                    val originOk = request.origin?.host.equals("appassets.androidplatform.net", ignoreCase = true)
                    if (originOk && wantsAudio) {
                        try { request.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) } catch (_: Exception) { request.deny() }
                    } else {
                        request.deny()
                    }
                }
            }

            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                this@MainActivity.filePathCallback?.onReceiveValue(null)
                this@MainActivity.filePathCallback = filePathCallback
                return try {
                    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = "*/*"
                    }
                    startActivityForResult(intent, REQ_FILE_CHOOSER)
                    true
                } catch (_: Exception) {
                    this@MainActivity.filePathCallback = null
                    false
                }
            }
        }

        webView.loadUrl("https://appassets.androidplatform.net/assets/www/index.html")
        handleWidgetLaunchIntent(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleWidgetLaunchIntent(intent)
    }

    private fun handleWidgetLaunchIntent(intent: Intent?) {
        val act = intent?.getStringExtra("widget_action") ?: return
        intent.removeExtra("widget_action")
        if (isPageLoaded) {
            dispatchWidgetAction(act, 120L)
        } else {
            pendingWidgetAction = act
        }
    }

    private fun dispatchWidgetAction(act: String, delayMs: Long) {
        val actEsc = JSONObject.quote(act)
        if (this::webView.isInitialized && !isDestroyed) {
            webView.postDelayed({
                if (this::webView.isInitialized && !isDestroyed) {
                    try {
                        webView.evaluateJavascript("if(typeof window.onNativeWidgetOpenAction==='function')window.onNativeWidgetOpenAction($actEsc);", null)
                    } catch (_: Exception) {}
                }
            }, delayMs)
        }
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

            val statusChannel = NotificationChannel(
                CHANNEL_ID,
                "تاریخ روز در نوار وضعیت",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "نمایش دائمی تاریخ روز در نوار وضعیت بالای گوشی"
                setShowBadge(false)
            }
            nm.createNotificationChannel(statusChannel)

            val alertChannel = NotificationChannel(
                ALERT_CHANNEL_ID,
                "هشدار هوا، آلودگی و یادآورها",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "ارسال هشدار تغییر هوا، آلودگی هوا و یادآور یادداشت‌ها"
                setShowBadge(true)
            }
            nm.createNotificationChannel(alertChannel)
        }
    }

    private fun requestEssentialPermissionsIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED
            ) {
                isRequestingPermission = true
                ActivityCompat.requestPermissions(
                    this,
                    arrayOf(Manifest.permission.POST_NOTIFICATIONS),
                    100
                )
            }
        }
    }

    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        isRequestingPermission = false
        
        // Check for empty results to prevent crashes
        if (grantResults.isEmpty()) {
            if (requestCode == REQ_PERM_VOICE_MIC) {
                pendingSpeechTargetId = ""
                runOnUiThread {
                    try {
                        if (this::webView.isInitialized) {
                            webView.evaluateJavascript("if(typeof onNativeVoiceError==='function')onNativeVoiceError('permission_denied');", null)
                        }
                    } catch (_: Exception) {}
                }
            }
            return
        }
        
        when (requestCode) {
            100, 1011 -> {
                val notifGranted = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
                } else {
                    true
                }
                if (notifGranted) {
                    try { IconUpdater.refreshStatusDateNotificationIfEnabled(this) } catch (_: Exception) {}
                }
                runOnUiThread {
                    try {
                        if (this::webView.isInitialized && !isDestroyed) {
                            webView.evaluateJavascript("window.onNativeNotificationPermissionResult && window.onNativeNotificationPermissionResult($notifGranted);", null)
                        }
                    } catch (_: Exception) {}
                }
            }
            1004 -> {
                val granted = grantResults[0] == PackageManager.PERMISSION_GRANTED
                runOnUiThread {
                    try {
                        if (this::webView.isInitialized) {
                            webView.evaluateJavascript("window.onNativeCalendarPermissionResult && window.onNativeCalendarPermissionResult($granted);", null)
                        }
                    } catch (_: Exception) {}
                }
            }
            1012 -> {
                val granted = grantResults.any { it == PackageManager.PERMISSION_GRANTED }
                runOnUiThread {
                    try {
                        if (this::webView.isInitialized) {
                            webView.evaluateJavascript("window.onNativeLocationPermissionResult && window.onNativeLocationPermissionResult($granted);", null)
                        }
                    } catch (_: Exception) {}
                }
            }
            REQ_PERM_VOICE_MIC -> {
                val granted = grantResults[0] == PackageManager.PERMISSION_GRANTED
                val targetId = pendingSpeechTargetId
                val langCode = pendingSpeechLang
                if (granted && targetId.isNotEmpty()) {
                    launchVoiceRecognizer(targetId, langCode)
                } else {
                    pendingSpeechTargetId = ""
                    runOnUiThread {
                        try {
                            if (this::webView.isInitialized) {
                                webView.evaluateJavascript("if(typeof onNativeVoiceError==='function')onNativeVoiceError('permission_denied');", null)
                            }
                        } catch (_: Exception) {}
                    }
                }
            }
            REQ_PERM_WEB_AUDIO -> {
                val req = pendingWebPermRequest
                pendingWebPermRequest = null
                if (req != null) {
                    val granted = grantResults[0] == PackageManager.PERMISSION_GRANTED
                    runOnUiThread {
                        try {
                            if (granted) req.grant(req.resources) else req.deny()
                        } catch (_: Exception) {}
                    }
                }
            }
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

    private fun trNative(fa: String, ku: String, en: String): String {
        val lang = getSharedPreferences("smartcal_icon_prefs", Context.MODE_PRIVATE)
            .getString("app_lang", "fa") ?: "fa"
        return when (lang) {
            "en" -> en
            "ku" -> ku
            else -> fa
        }
    }

    private fun checkForGitHubUpdate(manual: Boolean = false) {
        networkExecutor.execute {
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
                    if (manual) runOnUiThread {
                        android.widget.Toast.makeText(this@MainActivity, trNative("خطا در ارتباط با سرور گیت‌هاب", "هەڵە لە پەیوەندی بە سێرڤەری گیت‌هاب", "Failed to connect to GitHub"), android.widget.Toast.LENGTH_SHORT).show()
                    }
                    return@execute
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

                val currentVer = packageManager.getPackageInfo(packageName, 0).versionName ?: "0"
                if (latestTag.isNotEmpty() && isNewerVersion(latestTag, currentVer) && apkUrl.isNotEmpty()) {
                    val updPrefs = getSharedPreferences("smartcal_update_prefs", Context.MODE_PRIVATE)
                    val lastPrompted = updPrefs.getString("last_prompted_tag", "") ?: ""
                    if (manual || lastPrompted != latestTag) {
                        updPrefs.edit().putString("last_prompted_tag", latestTag).apply()
                        val targetUrl = apkUrl
                        runOnUiThread {
                            if (!isFinishing && !isDestroyed) {
                                AlertDialog.Builder(this@MainActivity)
                                    .setTitle(trNative("نسخه جدید در دسترس است (v$latestTag)", "وەشانی نوێ بەردەستە (v$latestTag)", "Update Available (v$latestTag)"))
                                    .setMessage(trNative("نسخه فعلی شما: $currentVer\nبرای دانلود و نصب نسخه جدید روی دکمه زیر بزنید.", "وەشانی ئێستات: $currentVer\nبۆ داگرتن و دامەزراندنی وەشانی نوێ کرتە لە دوگمەی خوارەوە بکە.", "Current version: $currentVer\nTap below to download and install the new version."))
                                    .setPositiveButton(trNative("دانلود نسخه جدید", "داگرتنی وەشانی نوێ", "Download Update")) { _, _ ->
                                        try {
                                            val dlIntent = Intent(Intent.ACTION_VIEW, Uri.parse(targetUrl)).apply {
                                                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                                            }
                                            startActivity(dlIntent)
                                        } catch (_: Exception) {}
                                    }
                                    .setNegativeButton(trNative("بعداً", "دواتر", "Later"), null)
                                    .show()
                            }
                        }
                    }
                } else if (manual) {
                    runOnUiThread {
                        android.widget.Toast.makeText(this@MainActivity, trNative("شما از آخرین نسخه ($currentVer) استفاده می‌کنید ✅", "تۆ دوایین وەشان ($currentVer) بەکاردێنیت ✅", "You are on the latest version ($currentVer) ✅"), android.widget.Toast.LENGTH_SHORT).show()
                    }
                }
            } catch (_: Exception) {
                if (manual) {
                    runOnUiThread {
                        android.widget.Toast.makeText(this@MainActivity, trNative("خطا در بررسی نسخه جدید (اتصال اینترنت را بررسی کنید)", "هەڵە لە پشکنینی وەشانی نوێ (ئینتەرنێت بپشکنە)", "Update check failed (check your internet connection)"), android.widget.Toast.LENGTH_SHORT).show()
                    }
                }
            } finally {
                try { conn?.disconnect() } catch (_: Exception) {}
            }
        }
    }

    private fun createDayNumberBitmap(dayText: String): Bitmap {
        // Delegate to IconUpdater to avoid code duplication
        return IconUpdater.createDayNumberBitmap(dayText)
    }


    private fun pushNativeDarkStateToWebView(isNight: Boolean, force: Boolean = false) {
        if (!this::webView.isInitialized || isDestroyed) return
        if (!force && lastPushedDarkState == isNight) return
        lastPushedDarkState = isNight
        runOnUiThread {
            if (this::webView.isInitialized && !isDestroyed) {
                webView.evaluateJavascript(
                    "window.__nativeSystemDark=$isNight; if(typeof applyCfg==='function'){applyCfg();} if(typeof render==='function'){render();}",
                    null
                )
            }
        }
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        val isNight = (newConfig.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES
        pushNativeDarkStateToWebView(isNight)
    }

    override fun onPause() {
        if (::webView.isInitialized) {
            try { webView.onPause() } catch (_: Exception) {}
        }
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        userLeftApp = false
        isRequestingPermission = false
        enableHighRefreshRate()
        if (::webView.isInitialized) { try { webView.onResume() } catch (_: Exception) {} }
        // Do NOT toggle launcher activity-alias in onResume(); Android kills the foreground Activity on first install!
        // Only schedule the midnight alarm safely here; icon alias swap happens cleanly in onStop().
        try {
            IconUpdater.scheduleNextMidnight(this)
        } catch (_: Exception) {}
        val isNight = (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES
        pushNativeDarkStateToWebView(isNight)
    }

    override fun onDestroy() {
        try {
            activeLocCleanups.toList().forEach { it() }
            activeLocCleanups.clear()
        } catch (_: Exception) {}
        try { networkExecutor.shutdownNow() } catch (_: Exception) {}
        if (this::webView.isInitialized) {
            try {
                webView.stopLoading()
                webView.removeJavascriptInterface("AndroidBridge")
                (webView.parent as? android.view.ViewGroup)?.removeView(webView)
                webView.clearHistory()
                webView.destroy()
            } catch (_: Exception) {}
        }
        super.onDestroy()
    }

    private fun launchVoiceRecognizer(targetInputId: String, langCode: String) {
        runOnUiThread {
            try {
                pendingSpeechTargetId = targetInputId
                pendingSpeechLang = langCode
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
                if (intent.resolveActivity(packageManager) != null) {
                    startActivityForResult(intent, REQ_SPEECH_TO_TEXT)
                } else {
                    pendingSpeechTargetId = ""
                    webView.evaluateJavascript("if(typeof onNativeVoiceError==='function')onNativeVoiceError('no_recognizer');", null)
                }
            } catch (_: Exception) {
                pendingSpeechTargetId = ""
                webView.evaluateJavascript("if(typeof onNativeVoiceError==='function')onNativeVoiceError('err');", null)
            }
        }
    }

    inner class AndroidBridge {
        @JavascriptInterface
        fun syncStatusBarColor(hexColor: String, isLightIcons: Boolean) {
            runOnUiThread {
                try {
                    val parsedColor = Color.parseColor(hexColor)
                    getSharedPreferences("smartcal_icon_prefs", Context.MODE_PRIVATE)
                        .edit().putInt("boot_bg_color", parsedColor).apply()
                    window.decorView.setBackgroundColor(parsedColor)
                    if (this@MainActivity::webView.isInitialized) webView.setBackgroundColor(parsedColor)
                    // Use actual color luminance so light backgrounds ALWAYS get dark/black icons
                    val isLightBg = ColorUtils.calculateLuminance(parsedColor) > 0.45
                    applySystemBars(parsedColor, isLightBg)
                } catch (_: Exception) {}
            }
        }


        @JavascriptInterface
        fun syncCalendarAndLangToIcon(calType: String, lang: String) {
            runOnUiThread {
                try {
                    IconUpdater.updatePreferencesAndIcon(this@MainActivity, calType, lang, deferIconSwitch = true)
                } catch (_: Exception) {}
            }
        }



        @JavascriptInterface
        fun openExternalUrl(url: String) {
            if (!url.startsWith("https://")) return
            runOnUiThread {
                try {
                    val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                    startActivity(intent)
                } catch (_: Exception) {}
            }
        }

        @JavascriptInterface
        fun showNativeToast(msg: String) {
            runOnUiThread {
                try {
                    android.widget.Toast.makeText(this@MainActivity, msg, android.widget.Toast.LENGTH_SHORT).show()
                } catch (_: Exception) {}
            }
        }

        @JavascriptInterface
        fun requestMicAndNotifPermissions() {
            runOnUiThread { requestEssentialPermissionsIfNeeded() }
        }

        @JavascriptInterface
        fun showAlertNotification(title: String, body: String): Boolean {
            return try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                    ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED
                ) {
                    runOnUiThread { requestEssentialPermissionsIfNeeded() }
                    return false
                }
                val launchIntent = Intent(this@MainActivity, MainActivity::class.java).apply {
                    flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
                }
                val pi = PendingIntent.getActivity(
                    this@MainActivity,
                    alertSeqId,
                    launchIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )
                val notif = NotificationCompat.Builder(this@MainActivity, ALERT_CHANNEL_ID)
                    .setSmallIcon(R.drawable.ic_stat_calendar)
                    .setContentTitle(title)
                    .setContentText(body)
                    .setStyle(NotificationCompat.BigTextStyle().bigText(body))
                    .setAutoCancel(true)
                    .setPriority(NotificationCompat.PRIORITY_HIGH)
                    .setContentIntent(pi)
                    .build()
                val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
                nm.notify(alertSeqId++, notif)
                true
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun showStatusDateNotification(dayNum: String, title: String, body: String): Boolean {
            return try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                    ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED
                ) {
                    runOnUiThread { requestEssentialPermissionsIfNeeded() }
                    return false
                }
                val launchIntent = Intent(this@MainActivity, MainActivity::class.java).apply {
                    flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
                }
                val pi = PendingIntent.getActivity(
                    this@MainActivity,
                    0,
                    launchIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )
                val dayBitmap = createDayNumberBitmap(dayNum)
                val dayIcon = IconCompat.createWithBitmap(dayBitmap)
                val notifBuilder = NotificationCompat.Builder(this@MainActivity, CHANNEL_ID)
                    .setSmallIcon(dayIcon)
                    .setContentTitle(title)
                    .setOngoing(true)
                    .setSilent(true)
                    .setPriority(NotificationCompat.PRIORITY_LOW)
                    .setContentIntent(pi)
                if (body.isNotBlank()) {
                    notifBuilder.setContentText(body)
                }
                val notif = notifBuilder.build()
                val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
                nm.notify(NOTIF_ID, notif)
                IconUpdater.setStatusNotifEnabled(this@MainActivity, true)
                true
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun cancelStatusDateNotification() {
            try {
                val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
                nm.cancel(NOTIF_ID)
                IconUpdater.setStatusNotifEnabled(this@MainActivity, false)
            } catch (_: Exception) {}
        }

        @JavascriptInterface
        fun syncStatusNotifCalendars(calsCsv: String) {
            try {
                IconUpdater.setStatusNotifCalendars(this@MainActivity, calsCsv)
            } catch (_: Exception) {}
        }


        @JavascriptInterface
        fun hasCalendarPermission(): Boolean {
            val r = ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.READ_CALENDAR) == PackageManager.PERMISSION_GRANTED
            val w = ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.WRITE_CALENDAR) == PackageManager.PERMISSION_GRANTED
            return r && w
        }

        @JavascriptInterface
        fun requestCalendarPermission() {
            runOnUiThread {
                isRequestingPermission = true
                    ActivityCompat.requestPermissions(
                    this@MainActivity,
                    arrayOf(Manifest.permission.READ_CALENDAR, Manifest.permission.WRITE_CALENDAR),
                    1004
                )
            }
        }

        private fun queryCalendarEventsJson(startMs: Long, endMs: Long): String {
            if (!hasCalendarPermission()) return "[]"
            val arr = JSONArray()
            try {
                val builder = CalendarContract.Instances.CONTENT_URI.buildUpon()
                android.content.ContentUris.appendId(builder, startMs)
                android.content.ContentUris.appendId(builder, endMs)
                val proj = arrayOf(
                    CalendarContract.Instances.TITLE,
                    CalendarContract.Instances.BEGIN,
                    CalendarContract.Instances.END,
                    CalendarContract.Instances.ALL_DAY,
                    CalendarContract.Instances.CALENDAR_DISPLAY_NAME
                )
                contentResolver.query(builder.build(), proj, null, null, "${CalendarContract.Instances.BEGIN} ASC")?.use { cur ->
                    var count = 0
                    while (cur.moveToNext() && count < 300) {
                        val obj = JSONObject()
                        obj.put("title", cur.getString(0) ?: "")
                        obj.put("startMs", cur.getLong(1))
                        obj.put("endMs", cur.getLong(2))
                        obj.put("allDay", cur.getInt(3) == 1)
                        obj.put("calendarName", cur.getString(4) ?: "Google")
                        arr.put(obj)
                        count++
                    }
                }
            } catch (_: Exception) {}
            return arr.toString()
        }

        @JavascriptInterface
        fun getCalendarEvents(startMs: Long, endMs: Long): String {
            return queryCalendarEventsJson(startMs, endMs)
        }

        @JavascriptInterface
        fun getCalendarEventsAsync(reqId: String, startMs: Long, endMs: Long) {
            networkExecutor.execute {
                val json = queryCalendarEventsJson(startMs, endMs)
                val idEsc = JSONObject.quote(reqId)
                val jsonEsc = JSONObject.quote(json)
                if (this@MainActivity::webView.isInitialized && !isDestroyed) {
                    webView.post {
                        try {
                            webView.evaluateJavascript(
                                "if(typeof window.__onNativeCalendarEvents==='function')window.__onNativeCalendarEvents($idEsc,$jsonEsc);",
                                null
                            )
                        } catch (_: Exception) {}
                    }
                }
            }
        }

        @JavascriptInterface
        fun addCalendarEvent(title: String, desc: String, startMs: Long, endMs: Long, allDay: Boolean): Boolean {
            if (!hasCalendarPermission()) return false
            return try {
                var calId = -1L
                val proj = arrayOf(CalendarContract.Calendars._ID, CalendarContract.Calendars.IS_PRIMARY)
                val sel = "${CalendarContract.Calendars.VISIBLE} = 1 AND ${CalendarContract.Calendars.CALENDAR_ACCESS_LEVEL} >= ${CalendarContract.Calendars.CAL_ACCESS_CONTRIBUTOR}"
                contentResolver.query(CalendarContract.Calendars.CONTENT_URI, proj, sel, null, "${CalendarContract.Calendars.IS_PRIMARY} DESC")?.use { c ->
                    if (c.moveToFirst()) calId = c.getLong(0)
                }
                if (calId == -1L) return false
                val values = ContentValues().apply {
                    put(CalendarContract.Events.CALENDAR_ID, calId)
                    put(CalendarContract.Events.TITLE, title)
                    put(CalendarContract.Events.DESCRIPTION, desc)
                    put(CalendarContract.Events.DTSTART, startMs)
                    put(CalendarContract.Events.DTEND, if (endMs > startMs) endMs else startMs + 3600000L)
                    put(CalendarContract.Events.ALL_DAY, if (allDay) 1 else 0)
                    put(CalendarContract.Events.EVENT_TIMEZONE, TimeZone.getDefault().id)
                }
                contentResolver.insert(CalendarContract.Events.CONTENT_URI, values) != null
            } catch (_: Exception) {
                false
            }
        }


        @JavascriptInterface
        fun checkUpdateManual() {
            runOnUiThread {
                android.widget.Toast.makeText(this@MainActivity, trNative("در حال بررسی نسخه جدید...", "لە پشکنینی وەشانی نوێدایە...", "Checking for updates..."), android.widget.Toast.LENGTH_SHORT).show()
            }
            checkForGitHubUpdate(true)
        }

        @JavascriptInterface
        fun scheduleNativeAlarm(triggerMs: Long, title: String, body: String, reqCode: Int) {
            AlarmReceiver.scheduleAlarm(this@MainActivity, triggerMs, title, body, reqCode, persist = true)
        }

        @JavascriptInterface
        fun cancelNativeAlarm(reqCode: Int) {
            val alarmManager = getSystemService(Context.ALARM_SERVICE) as AlarmManager
            val alarmIntent = Intent(this@MainActivity, AlarmReceiver::class.java)
            val pendingIntent = PendingIntent.getBroadcast(
                this@MainActivity, reqCode, alarmIntent,
                PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
            )
            if (pendingIntent != null) {
                alarmManager.cancel(pendingIntent)
                pendingIntent.cancel()
            }
            AlarmReceiver.removeSavedAlarm(this@MainActivity, reqCode)
        }


        @JavascriptInterface
        fun updateWidgetData(city: String, weather: String, summary: String) {
            SmartCalWidgetProvider.saveContent(this@MainActivity, city, weather, summary)
        }

        @JavascriptInterface
        fun updateMarketWidgetData(jsonStr: String) {
            SmartCalMarketWidgetProvider.saveMarketData(this@MainActivity, jsonStr)
        }

        @JavascriptInterface
        fun saveTextFileNative(filename: String, mimeType: String, content: String) {
            runOnUiThread {
                try {
                    pendingSaveContent = content
                    val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = if (mimeType.isNotBlank()) mimeType else "application/json"
                        putExtra(Intent.EXTRA_TITLE, if (filename.isNotBlank()) filename else "SmartCal-Backup.json")
                    }
                    startActivityForResult(intent, REQ_SAVE_BACKUP_FILE)
                } catch (_: Exception) {
                    pendingSaveContent = null
                    webView.evaluateJavascript("if(typeof window.onNativeFileSaved==='function')window.onNativeFileSaved(false);", null)
                }
            }
        }

        @JavascriptInterface
        fun pickTextFileNative(mimeType: String) {
            runOnUiThread {
                try {
                    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = "*/*"
                        putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("application/json", "text/plain", "application/octet-stream"))
                    }
                    startActivityForResult(intent, REQ_OPEN_BACKUP_FILE)
                } catch (_: Exception) {}
            }
        }

        @JavascriptInterface
        fun triggerHaptic(kind: String) {
            runOnUiThread {
                try {
                    val vibrator: Vibrator? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                        val vm = getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
                        vm?.defaultVibrator
                    } else {
                        @Suppress("DEPRECATION")
                        getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
                    }
                    if (vibrator != null && vibrator.hasVibrator()) {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                            val effectId = when (kind) {
                                "heavy" -> VibrationEffect.EFFECT_HEAVY_CLICK
                                "medium" -> VibrationEffect.EFFECT_CLICK
                                else -> VibrationEffect.EFFECT_TICK
                            }
                            vibrator.vibrate(VibrationEffect.createPredefined(effectId))
                        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                            val ms = when (kind) {
                                "heavy" -> 28L
                                "medium" -> 16L
                                else -> 10L
                            }
                            val amp = when (kind) {
                                "heavy" -> 220
                                "medium" -> 160
                                else -> 110
                            }
                            vibrator.vibrate(VibrationEffect.createOneShot(ms, amp))
                        } else {
                            @Suppress("DEPRECATION")
                            vibrator.vibrate(if (kind == "heavy") 25L else 12L)
                        }
                        return@runOnUiThread
                    }
                } catch (_: Exception) {}
                try {
                    if (this@MainActivity::webView.isInitialized) {
                        val code = when (kind) {
                            "heavy" -> HapticFeedbackConstants.LONG_PRESS
                            "medium" -> HapticFeedbackConstants.KEYBOARD_TAP
                            else -> HapticFeedbackConstants.CLOCK_TICK
                        }
                        @Suppress("DEPRECATION")
                        webView.performHapticFeedback(
                            code,
                            HapticFeedbackConstants.FLAG_IGNORE_VIEW_SETTING or HapticFeedbackConstants.FLAG_IGNORE_GLOBAL_SETTING
                        )
                    }
                } catch (_: Exception) {}
            }
        }

        @JavascriptInterface
        fun requestDeviceAuth() {
            runOnUiThread {
                try {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                        val builder = BiometricPrompt.Builder(this@MainActivity)
                            .setTitle("Smart Cal")
                            .setSubtitle(trNative("احراز هویت با اثر انگشت یا قفل گوشی", "پشتڕاستکردنەوە بە پەنجەمۆر یان قفڵی مۆبایل", "Authenticate with fingerprint or screen lock"))
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                            builder.setAllowedAuthenticators(
                                BiometricManager.Authenticators.BIOMETRIC_STRONG or
                                    BiometricManager.Authenticators.BIOMETRIC_WEAK or
                                    BiometricManager.Authenticators.DEVICE_CREDENTIAL
                            )
                        } else if (Build.VERSION.SDK_INT == Build.VERSION_CODES.Q) {
                            @Suppress("DEPRECATION")
                            builder.setDeviceCredentialAllowed(true)
                        } else {
                            builder.setNegativeButton(trNative("انصراف", "هەڵوەشاندنەوە", "Cancel"), mainExecutor) { _, _ ->
                                webView.evaluateJavascript("if(typeof window.onNativeDeviceAuthResult==='function')window.onNativeDeviceAuthResult(false);", null)
                            }
                        }
                        val prompt = builder.build()
                        val cancelSignal = CancellationSignal()
                        prompt.authenticate(
                            cancelSignal,
                            mainExecutor,
                            object : BiometricPrompt.AuthenticationCallback() {
                                override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult?) {
                                    runOnUiThread {
                                        if (this@MainActivity::webView.isInitialized && !isDestroyed) {
                                            webView.evaluateJavascript("if(typeof window.onNativeDeviceAuthResult==='function')window.onNativeDeviceAuthResult(true);", null)
                                        }
                                    }
                                }

                                override fun onAuthenticationError(errorCode: Int, errString: CharSequence?) {
                                    runOnUiThread {
                                        if (this@MainActivity::webView.isInitialized && !isDestroyed) {
                                            webView.evaluateJavascript("if(typeof window.onNativeDeviceAuthResult==='function')window.onNativeDeviceAuthResult(false);", null)
                                        }
                                    }
                                }
                            }
                        )
                    } else {
                        val km = getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager
                        @Suppress("DEPRECATION")
                        val intent = km.createConfirmDeviceCredentialIntent("Smart Cal", trNative("احراز هویت برای باز کردن قفل برنامه", "پشتڕاستکردنەوە بۆ کردنەوەی قفڵی ئەپ", "Authenticate to unlock Smart Cal"))
                        if (intent != null) {
                            startActivityForResult(intent, REQ_DEVICE_AUTH)
                        } else {
                            webView.evaluateJavascript("if(typeof window.onNativeDeviceAuthResult==='function')window.onNativeDeviceAuthResult(true);", null)
                        }
                    }
                } catch (_: Exception) {
                    webView.evaluateJavascript("if(typeof window.onNativeDeviceAuthResult==='function')window.onNativeDeviceAuthResult(false);", null)
                }
            }
        }

        @JavascriptInterface
        fun isSystemDarkMode(): Boolean {
            return (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES
        }

        @JavascriptInterface
        fun getSystemThemeJson(): String {
            return try {
                val isNight = (resources.configuration.uiMode and android.content.res.Configuration.UI_MODE_NIGHT_MASK) ==
                    android.content.res.Configuration.UI_MODE_NIGHT_YES
                val brand = (Build.MANUFACTURER ?: "Android").trim()
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    fun hexOf(resId: Int): String {
                        val c = ContextCompat.getColor(this@MainActivity, resId)
                        return String.format("#%06X", 0xFFFFFF and c)
                    }
                    val priLight = hexOf(android.R.color.system_accent1_600)
                    val priDark = hexOf(android.R.color.system_accent1_200)
                    val bgLight = hexOf(android.R.color.system_neutral1_50)
                    val cardLight = hexOf(android.R.color.system_neutral1_10)
                    val subLight = hexOf(android.R.color.system_neutral2_100)
                    val bgDark = hexOf(android.R.color.system_neutral1_900)
                    val cardDark = hexOf(android.R.color.system_neutral1_800)
                    val subDark = hexOf(android.R.color.system_neutral2_700)
                    JSONObject().apply {
                        put("supported", true)
                        put("isDark", isNight)
                        put("uiStyle", "android17")
                        put("brand", brand)
                        put("priLight", priLight)
                        put("priDark", priDark)
                        put("bgLight", bgLight)
                        put("cardLight", cardLight)
                        put("subLight", subLight)
                        put("bgDark", bgDark)
                        put("cardDark", cardDark)
                        put("subDark", subDark)
                    }.toString()
                } else {
                    JSONObject().apply {
                        put("supported", false)
                        put("isDark", isNight)
                        put("uiStyle", "android17")
                        put("brand", brand)
                    }.toString()
                }
            } catch (_: Exception) {
                """{"supported":false,"isDark":false,"uiStyle":"android17","brand":"Android"}"""
            }
        }

        @JavascriptInterface
        fun hasNotificationPermission(): Boolean {
            return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
            } else {
                true
            }
        }

        @JavascriptInterface
        fun requestNotificationPermission() {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                runOnUiThread {
                    isRequestingPermission = true
                    ActivityCompat.requestPermissions(
                        this@MainActivity,
                        arrayOf(Manifest.permission.POST_NOTIFICATIONS),
                        1011
                    )
                }
            }
        }

        @JavascriptInterface
        fun hasLocationPermission(): Boolean {
            val fine = ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
            val coarse = ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
            return fine || coarse
        }

        @JavascriptInterface
        fun requestLocationPermission() {
            runOnUiThread {
                isRequestingPermission = true
                    ActivityCompat.requestPermissions(
                    this@MainActivity,
                    arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION),
                    1012
                )
            }
        }

        @SuppressLint("MissingPermission")
        @JavascriptInterface
        fun getExactLocationAsync(reqId: String) {
            val idEsc = JSONObject.quote(reqId)
            fun deliver(loc: Location?) {
                val payload = JSONObject().apply {
                    if (loc != null) {
                        put("ok", true)
                        put("lat", loc.latitude)
                        put("lon", loc.longitude)
                        put("accuracy", loc.accuracy.toDouble())
                        put("provider", loc.provider ?: "gps")
                    } else {
                        put("ok", false)
                    }
                }.toString()
                val resEsc = JSONObject.quote(payload)
                if (this@MainActivity::webView.isInitialized && !isDestroyed) {
                    webView.post {
                        try {
                            webView.evaluateJavascript("window.__onNativeLocationResult && window.__onNativeLocationResult($idEsc, $resEsc);", null)
                        } catch (_: Exception) {}
                    }
                }
            }
            if (!hasLocationPermission()) {
                deliver(null)
                return
            }
            runOnUiThread {
                try {
                    val lm = getSystemService(Context.LOCATION_SERVICE) as? LocationManager
                    if (lm == null) { deliver(null); return@runOnUiThread }
                    val providers = mutableListOf<String>()
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && lm.isProviderEnabled(LocationManager.FUSED_PROVIDER)) {
                        providers.add(LocationManager.FUSED_PROVIDER)
                    }
                    if (lm.isProviderEnabled(LocationManager.GPS_PROVIDER)) providers.add(LocationManager.GPS_PROVIDER)
                    if (lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) providers.add(LocationManager.NETWORK_PROVIDER)

                    var bestCached: Location? = null
                    val nowMs = System.currentTimeMillis()
                    for (p in listOf(LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER)) {
                        try {
                            val l = lm.getLastKnownLocation(p)
                            if (l != null) {
                                if (bestCached == null || l.time > bestCached.time) bestCached = l
                            }
                        } catch (_: Exception) {}
                    }
                    if (bestCached != null && (nowMs - bestCached.time) < 120_000L && bestCached.accuracy <= 120f) {
                        deliver(bestCached)
                        return@runOnUiThread
                    }
                    if (providers.isEmpty()) {
                        deliver(bestCached)
                        return@runOnUiThread
                    }

                    var finished = false
                    val handler = Handler(Looper.getMainLooper())
                    val activeListeners = mutableListOf<LocationListener>()
                    lateinit var cleanupRef: () -> Unit
                    lateinit var timeoutRun: Runnable
                    val finishOnce: (Location?) -> Unit = { loc ->
                        if (!finished) {
                            finished = true
                            handler.removeCallbacks(timeoutRun)
                            activeLocCleanups.remove(cleanupRef)
                            activeListeners.forEach { try { lm.removeUpdates(it) } catch (_: Exception) {} }
                            activeListeners.clear()
                            deliver(loc ?: bestCached)
                        }
                    }
                    timeoutRun = Runnable { finishOnce(bestCached) }
                    cleanupRef = {
                        if (!finished) {
                            finished = true
                            handler.removeCallbacks(timeoutRun)
                            activeListeners.forEach { try { lm.removeUpdates(it) } catch (_: Exception) {} }
                            activeListeners.clear()
                        }
                    }
                    activeLocCleanups.add(cleanupRef)
                    handler.postDelayed(timeoutRun, 8000L)

                    for (prov in providers) {
                        try {
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                                lm.getCurrentLocation(prov, null, mainExecutor) { loc ->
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
                        } catch (_: Exception) {}
                    }
                } catch (_: Exception) {
                    deliver(null)
                }
            }
        }

        @JavascriptInterface
        fun syncWidgetCalendarData(json: String) {
            SmartCalMonthWidgetProvider.saveCalendarSync(this@MainActivity, json)
        }

        @JavascriptInterface
        fun syncWidgetTheme(uiStyle: String, themeMode: String, accentHex: String, calType: String, lang: String) {
            SmartCalWidgetProvider.saveTheme(this@MainActivity, uiStyle, themeMode, accentHex, calType, lang)
            SmartCalMarketWidgetProvider.updateAllWidgets(this@MainActivity)
        }

        @JavascriptInterface
        fun startVoiceDictation(targetInputId: String, langCode: String) {
            runOnUiThread {
                val hasMic = ContextCompat.checkSelfPermission(
                    this@MainActivity,
                    Manifest.permission.RECORD_AUDIO
                ) == PackageManager.PERMISSION_GRANTED
                if (!hasMic) {
                    pendingSpeechTargetId = targetInputId
                    pendingSpeechLang = langCode
                    isRequestingPermission = true
                    ActivityCompat.requestPermissions(
                        this@MainActivity,
                        arrayOf(Manifest.permission.RECORD_AUDIO),
                        REQ_PERM_VOICE_MIC
                    )
                    return@runOnUiThread
                }
                launchVoiceRecognizer(targetInputId, langCode)
            }
        }

        @JavascriptInterface
        fun setPrivacyLockActive(locked: Boolean) {
            runOnUiThread {
                try {
                    if (locked) {
                        window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
                    } else {
                        window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
                    }
                } catch (_: Exception) {}
            }
        }

        @JavascriptInterface
        fun fetchUrlNativeAsync(reqId: String, urlString: String) {
            val idEsc = JSONObject.quote(reqId)
            if (!isAllowedFetchUrl(urlString)) {
                if (this@MainActivity::webView.isInitialized && !isDestroyed) {
                    webView.post {
                        try {
                            webView.evaluateJavascript(
                                "if(typeof window.__onNativeFetchDone==='function')window.__onNativeFetchDone($idEsc,\"\");",
                                null
                            )
                        } catch (_: Exception) {}
                    }
                }
                return
            }
            networkExecutor.execute {
                var conn: HttpURLConnection? = null
                val result = try {
                    conn = (URL(urlString).openConnection() as HttpURLConnection).apply {
                        connectTimeout = 9000
                        readTimeout = 9000
                        requestMethod = "GET"
                        setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 17) SmartCal/82.1")
                    }
                    if (conn.responseCode in 200..299) {
                        readBoundedText(conn.inputStream)
                    } else ""
                } catch (_: Exception) {
                    ""
                } finally {
                    try { conn?.disconnect() } catch (_: Exception) {}
                }
                val resEsc = JSONObject.quote(result)
                if (this@MainActivity::webView.isInitialized && !isDestroyed) {
                    webView.post {
                        try {
                            webView.evaluateJavascript(
                                "if(typeof window.__onNativeFetchDone==='function')window.__onNativeFetchDone($idEsc,$resEsc);",
                                null
                            )
                        } catch (_: Exception) {}
                    }
                }
            }
        }

    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == REQ_DEVICE_AUTH) {
            val ok = (resultCode == Activity.RESULT_OK)
            if (this::webView.isInitialized && !isDestroyed) {
                runOnUiThread {
                    try {
                        webView.evaluateJavascript("if(typeof window.onNativeDeviceAuthResult==='function')window.onNativeDeviceAuthResult($ok);", null)
                    } catch (_: Exception) {}
                }
            }
            return
        }
        if (requestCode == REQ_FILE_CHOOSER) {
            val cb = filePathCallback
            filePathCallback = null
            val uris = if (resultCode == Activity.RESULT_OK && data?.data != null) arrayOf(data.data!!) else null
            cb?.onReceiveValue(uris)
            return
        }
        if (requestCode == REQ_SAVE_BACKUP_FILE) {
            val content = pendingSaveContent
            pendingSaveContent = null
            var savedOk = false
            if (resultCode == Activity.RESULT_OK && data?.data != null && content != null) {
                try {
                    contentResolver.openOutputStream(data.data!!)?.use { os ->
                        os.write(content.toByteArray(Charsets.UTF_8))
                        os.flush()
                    }
                    savedOk = true
                } catch (_: Exception) {
                    savedOk = false
                }
            }
            if (this::webView.isInitialized && !isDestroyed) {
                runOnUiThread {
                    try {
                        webView.evaluateJavascript("if(typeof window.onNativeFileSaved==='function')window.onNativeFileSaved($savedOk);", null)
                    } catch (_: Exception) {}
                }
            }
            return
        }
        if (requestCode == REQ_OPEN_BACKUP_FILE) {
            if (resultCode == Activity.RESULT_OK && data?.data != null) {
                val uri = data.data!!
                networkExecutor.execute {
                    val text = try {
                        contentResolver.openInputStream(uri)?.bufferedReader(Charsets.UTF_8)?.use { it.readText() } ?: ""
                    } catch (_: Exception) {
                        ""
                    }
                    val escText = JSONObject.quote(text)
                    if (this@MainActivity::webView.isInitialized && !isDestroyed) {
                        webView.post {
                            try {
                                webView.evaluateJavascript("if(typeof window.onNativeJsonBackupPicked==='function')window.onNativeJsonBackupPicked($escText);", null)
                            } catch (_: Exception) {}
                        }
                    }
                }
            }
            return
        }
        if (requestCode == REQ_SPEECH_TO_TEXT) {
            val targetId = pendingSpeechTargetId
            pendingSpeechTargetId = ""
            if (resultCode == Activity.RESULT_OK && data != null) {
                val matches = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)
                val spoken = matches?.firstOrNull()?.trim() ?: ""
                if (spoken.isNotEmpty() && targetId.isNotEmpty()) {
                    val escaped = org.json.JSONObject.quote(spoken)
                    val tidEsc = org.json.JSONObject.quote(targetId)
                    webView.post {
                        webView.evaluateJavascript("if(typeof onNativeVoiceResult==='function')onNativeVoiceResult($tidEsc,$escaped);", null)
                    }
                    return
                }
            }
            webView.post {
                webView.evaluateJavascript("if(typeof onNativeVoiceError==='function')onNativeVoiceError('cancelled');", null)
            }
        }
    }

}
