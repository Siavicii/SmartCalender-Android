# Keep WebView JavaScript bridge class & annotated methods
-keepattributes JavascriptInterface, *Annotation*
-keep class com.smartcal.app.MainActivity$AndroidBridge { *; }
-keepclassmembers class com.smartcal.app.MainActivity$AndroidBridge {
    @android.webkit.JavascriptInterface <methods>;
}

# Keep BroadcastReceivers and AppWidgetProviders referenced in AndroidManifest.xml
-keep class com.smartcal.app.** extends android.content.BroadcastReceiver { *; }
-keep class com.smartcal.app.** extends android.appwidget.AppWidgetProvider { *; }
