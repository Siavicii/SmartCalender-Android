package com.smartcal.app.workers

import android.content.Context
import androidx.work.*
import com.smartcal.app.utils.AppLogger
import java.util.concurrent.TimeUnit

object WorkerScheduler {
    
    private const val WIDGET_UPDATE_WORK = "widget_update_work"
    private const val MIDNIGHT_UPDATE_WORK = "midnight_update_work"
    
    /**
     * Schedule periodic widget updates (every 15 minutes)
     */
    fun schedulePeriodicWidgetUpdate(context: Context) {
        try {
            val constraints = Constraints.Builder()
                .setRequiresBatteryNotLow(false)
                .build()
            
            val workRequest = PeriodicWorkRequestBuilder<WidgetUpdateWorker>(
                repeatInterval = 15,
                repeatIntervalTimeUnit = TimeUnit.MINUTES
            )
                .setConstraints(constraints)
                .setBackoffCriteria(
                    BackoffPolicy.EXPONENTIAL,
                    WorkRequest.MIN_BACKOFF_MILLIS,
                    TimeUnit.MILLISECONDS
                )
                .build()
            
            WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                WIDGET_UPDATE_WORK,
                ExistingPeriodicWorkPolicy.KEEP,
                workRequest
            )
            
            AppLogger.d("WorkerScheduler", "Periodic widget update scheduled")
        } catch (e: Exception) {
            AppLogger.logError(e, "WorkerScheduler.schedulePeriodicWidgetUpdate")
        }
    }
    
    /**
     * Schedule one-time widget update
     */
    fun scheduleOneTimeWidgetUpdate(context: Context, delaySeconds: Long = 0) {
        try {
            val workRequest = OneTimeWorkRequestBuilder<WidgetUpdateWorker>()
                .setInitialDelay(delaySeconds, TimeUnit.SECONDS)
                .build()
            
            WorkManager.getInstance(context).enqueue(workRequest)
            
            AppLogger.d("WorkerScheduler", "One-time widget update scheduled with delay: ${delaySeconds}s")
        } catch (e: Exception) {
            AppLogger.logError(e, "WorkerScheduler.scheduleOneTimeWidgetUpdate")
        }
    }
    
    /**
     * Cancel all scheduled work
     */
    fun cancelAllWork(context: Context) {
        try {
            WorkManager.getInstance(context).cancelAllWork()
            AppLogger.d("WorkerScheduler", "All work cancelled")
        } catch (e: Exception) {
            AppLogger.logError(e, "WorkerScheduler.cancelAllWork")
        }
    }
}
