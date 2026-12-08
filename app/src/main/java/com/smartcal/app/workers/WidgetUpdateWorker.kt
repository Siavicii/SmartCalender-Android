package com.smartcal.app.workers

import android.content.Context
import androidx.hilt.work.HiltWorker
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.smartcal.app.SmartCalMarketWidgetProvider
import com.smartcal.app.SmartCalMonthWidgetProvider
import com.smartcal.app.SmartCalWidgetProvider
import com.smartcal.app.utils.AppLogger
import dagger.assisted.Assisted
import dagger.assisted.AssistedInject
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

@HiltWorker
class WidgetUpdateWorker @AssistedInject constructor(
    @Assisted context: Context,
    @Assisted params: WorkerParameters
) : CoroutineWorker(context, params) {
    
    override suspend fun doWork(): Result = withContext(Dispatchers.IO) {
        try {
            AppLogger.d("WidgetUpdateWorker", "Starting widget update")
            
            // Update all widget types
            SmartCalWidgetProvider.updateAllWidgets(applicationContext)
            SmartCalMonthWidgetProvider.resetAndUpdateAll(applicationContext)
            SmartCalMarketWidgetProvider.updateAllWidgets(applicationContext)
            
            AppLogger.d("WidgetUpdateWorker", "Widget update completed successfully")
            Result.success()
        } catch (e: Exception) {
            AppLogger.logError(e, "WidgetUpdateWorker.doWork")
            
            // Retry on failure
            if (runAttemptCount < 3) {
                AppLogger.d("WidgetUpdateWorker", "Retrying... (attempt ${runAttemptCount + 1})")
                Result.retry()
            } else {
                AppLogger.e("WidgetUpdateWorker", "Max retries reached, giving up")
                Result.failure()
            }
        }
    }
}
