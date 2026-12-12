package com.smartcal.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import java.util.concurrent.Executors

class DateChangeReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        val pendingResult = goAsync()
        val appCtx = context.applicationContext
        bgExecutor.execute {
            try {
                // 1. Always re-arm next midnight alarm first (forced on date/time/boot broadcast)
                try { IconUpdater.scheduleNextMidnight(appCtx, force = true) } catch (_: Exception) {}

                // 2. Refresh persistent status bar date notification BEFORE icon alias switch
                try { IconUpdater.refreshStatusDateNotificationIfEnabled(appCtx) } catch (_: Exception) {}

                // 3. Update all home-screen widgets off the main thread
                try { SmartCalMonthWidgetProvider.resetAndUpdateAll(appCtx) } catch (_: Exception) {}
                try { SmartCalWidgetProvider.updateAllWidgets(appCtx, includeMonth = false) } catch (_: Exception) {}
                try { SmartCalMarketWidgetProvider.updateAllWidgets(appCtx) } catch (_: Exception) {}

                // 4. Re-register saved user note/event alarms
                try { AlarmReceiver.rescheduleAllSavedAlarms(appCtx) } catch (_: Exception) {}

                // 5. Switch launcher icon activity-alias LAST
                try { IconUpdater.updateTodayIcon(appCtx) } catch (_: Exception) {}
            } finally {
                try { pendingResult.finish() } catch (_: Exception) {}
            }
        }
    }

    companion object {
        private val bgExecutor = Executors.newSingleThreadExecutor()
    }
}
