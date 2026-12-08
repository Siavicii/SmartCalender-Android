# Keep JavaScript bridge methods exposed to WebView JavaScript.
-keepclassmembers class com.smartcal.app.MainActivity$AndroidBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.smartcal.app.** extends android.content.BroadcastReceiver { *; }
-keep class com.smartcal.app.** extends android.appwidget.AppWidgetProvider { *; }
