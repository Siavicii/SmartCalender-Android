package com.smartcal.app.services

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import com.smartcal.app.MainActivity
import com.smartcal.app.utils.AppLogger
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class NotificationService @Inject constructor() {
    
    companion object {
        const val CHANNEL_STATUS = "smartcal_status_date_channel"
        const val CHANNEL_ALERTS = "smartcal_alerts_channel"
        const val CHANNEL_UPDATES = "smartcal_updates_channel"
        const val NOTIFICATION_ID_STATUS = 6201
        const val NOTIFICATION_ID_ALERT_BASE = 6300
    }
    
    private val createdChannels = mutableSetOf<String>()
    
    fun createChannels(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val notificationManager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
            
            listOf(
                NotificationChannel(CHANNEL_STATUS, "وضعیت تقویم", NotificationManager.IMPORTANCE_LOW),
                NotificationChannel(CHANNEL_ALERTS, "هشدارها", NotificationManager.IMPORTANCE_HIGH),
                NotificationChannel(CHANNEL_UPDATES, "به‌روزرسانی‌ها", NotificationManager.IMPORTANCE_DEFAULT)
            ).forEach { channel ->
                if (!createdChannels.contains(channel.id)) {
                    notificationManager?.createNotificationChannel(channel)
                    createdChannels.add(channel.id)
                }
            }
        }
    }
    
    fun showStatusNotification(
        context: Context,
        title: String,
        message: String,
        notificationId: Int = NOTIFICATION_ID_STATUS,
        autoCancel: Boolean = false
    ) {
        try {
            createChannels(context)
            
            val intent = Intent(context, MainActivity::class.java)
            val pendingIntent = PendingIntent.getActivity(
                context, 0, intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            
            val notification = NotificationCompat.Builder(context, CHANNEL_STATUS)
                .setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentTitle(title)
                .setContentText(message)
                .setContentIntent(pendingIntent)
                .setAutoCancel(autoCancel)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .build()
            
            val notificationManager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
            notificationManager?.notify(notificationId, notification)
        } catch (e: Exception) {
            AppLogger.logError(e, "NotificationService.showStatusNotification")
        }
    }
    
    fun showAlertNotification(
        context: Context,
        title: String,
        message: String,
        notificationId: Int = NOTIFICATION_ID_ALERT_BASE,
        action: String? = null,
        actionIntent: Intent? = null
    ) {
        try {
            createChannels(context)
            
            val builder = NotificationCompat.Builder(context, CHANNEL_ALERTS)
                .setSmallIcon(android.R.drawable.ic_dialog_alert)
                .setContentTitle(title)
                .setContentText(message)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setAutoCancel(true)
                .setVibrate(longArrayOf(0, 300, 200, 300))
            
            if (action != null && actionIntent != null) {
                val pendingIntent = PendingIntent.getActivity(
                    context, notificationId, actionIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )
                builder.addAction(android.R.drawable.ic_dialog_info, action, pendingIntent)
            }
            
            val notificationManager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
            notificationManager?.notify(notificationId, builder.build())
        } catch (e: Exception) {
            AppLogger.logError(e, "NotificationService.showAlertNotification")
        }
    }
    
    fun showUpdateNotification(
        context: Context,
        newVersion: String,
        downloadUrl: String? = null
    ) {
        try {
            createChannels(context)
            
            val builder = NotificationCompat.Builder(context, CHANNEL_UPDATES)
                .setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentTitle("آپدیت جدید")
                .setContentText("نسخه $newVersion در دسترس است")
                .setPriority(NotificationCompat.PRIORITY_DEFAULT)
                .setAutoCancel(true)
            
            if (downloadUrl != null) {
                val intent = Intent(Intent.ACTION_VIEW).apply {
                    data = android.net.Uri.parse(downloadUrl)
                }
                val pendingIntent = PendingIntent.getActivity(
                    context, 1001, intent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )
                builder.addAction(android.R.drawable.stat_sys_download, "دانلود", pendingIntent)
            }
            
            val notificationManager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
            notificationManager?.notify(1000, builder.build())
        } catch (e: Exception) {
            AppLogger.logError(e, "NotificationService.showUpdateNotification")
        }
    }
    
    fun cancelNotification(context: Context, notificationId: Int) {
        try {
            val notificationManager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
            notificationManager?.cancel(notificationId)
        } catch (e: Exception) {
            AppLogger.logError(e, "NotificationService.cancelNotification")
        }
    }
}
