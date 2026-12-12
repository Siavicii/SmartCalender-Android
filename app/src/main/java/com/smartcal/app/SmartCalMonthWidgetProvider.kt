package com.smartcal.app

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.Typeface
import android.os.Bundle
import android.widget.RemoteViews
import org.json.JSONObject
import java.util.Calendar

class SmartCalMonthWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        for (id in appWidgetIds) {
            updateSingleWidget(context, appWidgetManager, id)
        }
    }

    override fun onAppWidgetOptionsChanged(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetId: Int,
        newOptions: Bundle
    ) {
        super.onAppWidgetOptionsChanged(context, appWidgetManager, appWidgetId, newOptions)
        updateSingleWidget(context, appWidgetManager, appWidgetId)
    }

    override fun onDeleted(context: Context, appWidgetIds: IntArray) {
        super.onDeleted(context, appWidgetIds)
        val editor = context.getSharedPreferences(SmartCalWidgetProvider.PREFS, Context.MODE_PRIVATE).edit()
        for (id in appWidgetIds) {
            editor.remove(offsetKeyFor(id))
        }
        editor.apply()
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        val action = intent.action ?: return
        if (action != ACTION_PREV_MONTH && action != ACTION_NEXT_MONTH && action != ACTION_RESET_TODAY) return
        val prefs = context.getSharedPreferences(SmartCalWidgetProvider.PREFS, Context.MODE_PRIVATE)
        val widgetId = intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID)
        if (widgetId != AppWidgetManager.INVALID_APPWIDGET_ID) {
            val key = offsetKeyFor(widgetId)
            val curOffset = prefs.getInt(key, prefs.getInt(KEY_MONTH_OFFSET, 0))
            val nextOffset = when (action) {
                ACTION_PREV_MONTH -> curOffset - 1
                ACTION_NEXT_MONTH -> curOffset + 1
                else -> 0
            }
            prefs.edit().putInt(key, nextOffset).apply()
            val mgr = AppWidgetManager.getInstance(context)
            updateSingleWidget(context, mgr, widgetId)
        } else {
            val curOffset = prefs.getInt(KEY_MONTH_OFFSET, 0)
            val nextOffset = when (action) {
                ACTION_PREV_MONTH -> curOffset - 1
                ACTION_NEXT_MONTH -> curOffset + 1
                else -> 0
            }
            prefs.edit().putInt(KEY_MONTH_OFFSET, nextOffset).apply()
            updateAllWidgets(context)
        }
    }

    companion object {
        private const val ACTION_PREV_MONTH = "com.smartcal.app.WIDGET_PREV_MONTH"
        private const val ACTION_NEXT_MONTH = "com.smartcal.app.WIDGET_NEXT_MONTH"
        private const val ACTION_RESET_TODAY = "com.smartcal.app.WIDGET_RESET_TODAY"
        private const val KEY_MONTH_OFFSET = "w_month_offset"
        private const val KEY_CAL_SYNC_JSON = "w_cal_sync_json"

        private fun offsetKeyFor(appWidgetId: Int) = "${KEY_MONTH_OFFSET}_$appWidgetId"

        // Base weekday labels starting from Saturday (0=Sat, 1=Sun, 2=Mon, 3=Tue, 4=Wed, 5=Thu, 6=Fri)
        private val FA_WD_SAT = arrayOf("ش", "ی", "د", "س", "چ", "پ", "ج")
        private val KU_WD_SAT = arrayOf("ش", "ی", "د", "س", "چ", "پ", "هـ")
        private val EN_WD_SAT = arrayOf("S", "S", "M", "T", "W", "T", "F")

        fun saveCalendarSync(context: Context, json: String) {
            context.getSharedPreferences(SmartCalWidgetProvider.PREFS, Context.MODE_PRIVATE)
                .edit().putString(KEY_CAL_SYNC_JSON, json).apply()
            updateAllWidgets(context)
        }

        fun resetAndUpdateAll(context: Context) {
            try {
                val mgr = AppWidgetManager.getInstance(context)
                val cn = ComponentName(context, SmartCalMonthWidgetProvider::class.java)
                val ids = mgr.getAppWidgetIds(cn)
                val editor = context.getSharedPreferences(SmartCalWidgetProvider.PREFS, Context.MODE_PRIVATE).edit()
                editor.putInt(KEY_MONTH_OFFSET, 0)
                for (id in ids) {
                    editor.putInt(offsetKeyFor(id), 0)
                }
                editor.apply()
                for (id in ids) {
                    updateSingleWidget(context, mgr, id)
                }
            } catch (_: Exception) {}
        }

        fun updateAllWidgets(context: Context) {
            try {
                val mgr = AppWidgetManager.getInstance(context)
                val cn = ComponentName(context, SmartCalMonthWidgetProvider::class.java)
                val ids = mgr.getAppWidgetIds(cn)
                for (id in ids) {
                    updateSingleWidget(context, mgr, id)
                }
            } catch (_: Exception) {}
        }

        private data class SyncedCalData(
            val firstDay: Int,
            val weekends: Set<Int>,
            val holidays: Set<String>,
            val remotes: Set<String>,
            val events: Set<String>,
            val notes: Set<String>
        )

        private fun loadSyncedData(context: Context, isGreg: Boolean): SyncedCalData {
            val defaultFirst = if (isGreg) 1 else 0 // 1=Sun for Greg, 0=Sat for Jalali/Kurdish
            val defaultWknds = if (isGreg) setOf(1) else setOf(6) // 1=Sun, 6=Fri
            val raw = context.getSharedPreferences(SmartCalWidgetProvider.PREFS, Context.MODE_PRIVATE)
                .getString(KEY_CAL_SYNC_JSON, null) ?: return SyncedCalData(defaultFirst, defaultWknds, emptySet(), emptySet(), emptySet(), emptySet())

            return try {
                val obj = JSONObject(raw)
                val fd = obj.optInt("firstDay", defaultFirst).coerceIn(0, 6)
                val wkSet = mutableSetOf<Int>()
                val wkArr = obj.optJSONArray("weekends")
                if (wkArr != null && wkArr.length() > 0) {
                    for (i in 0 until wkArr.length()) wkSet.add(wkArr.optInt(i))
                } else {
                    wkSet.addAll(defaultWknds)
                }
                fun toSet(key: String): Set<String> {
                    val out = HashSet<String>()
                    val arr = obj.optJSONArray(key) ?: return out
                    for (i in 0 until arr.length()) out.add(arr.optString(i))
                    return out
                }
                SyncedCalData(fd, wkSet, toSet("holidays"), toSet("remotes"), toSet("events"), toSet("notes"))
            } catch (_: Exception) {
                SyncedCalData(defaultFirst, defaultWknds, emptySet(), emptySet(), emptySet(), emptySet())
            }
        }

        private fun renderMonthGridBitmap(
            palette: SmartCalWidgetProvider.Companion.ThemePalette,
            headers: Array<String>,
            isRtl: Boolean,
            startCol: Int,
            daysInMonth: Int,
            todayDay: Int,
            weekendCols: Set<Int>,
            holidayDays: Set<Int>,
            remoteDays: Set<Int>,
            eventDays: Set<Int>,
            noteDays: Set<Int>,
            useFaDigits: Boolean,
            targetW: Int,
            targetH: Int
        ): Bitmap {
            val w = targetW.coerceIn(420, 680)
            val h = targetH.coerceIn(260, 520)
            val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            val canvas = Canvas(bmp)

            val cols = 7
            val colW = w.toFloat() / cols
            val totalCells = startCol + daysInMonth
            val rows = if (totalCells > 35) 6 else 5
            val headerH = (h * 0.145f).coerceIn(36f, 64f)
            val rowH = (h - headerH - 6f) / rows
            val cellMin = minOf(colW, rowH)

            val headPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                textSize = (cellMin * 0.44f).coerceIn(20f, 38f)
                typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
                textAlign = Paint.Align.CENTER
            }
            val dayPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                textSize = (cellMin * 0.56f).coerceIn(24f, 46f)
                typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
                textAlign = Paint.Align.CENTER
            }
            val todayTextPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                textSize = (cellMin * 0.56f).coerceIn(24f, 46f)
                typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
                textAlign = Paint.Align.CENTER
                color = Color.WHITE
            }
            val todayCirclePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                style = Paint.Style.FILL
                color = palette.accent
            }
            val eventDotPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                style = Paint.Style.FILL
                color = palette.accent
            }
            val noteDotPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                style = Paint.Style.FILL
                color = Color.parseColor("#10B981")
            }
            val bounds = Rect()

            // Draw weekday headers
            for (c in 0 until cols) {
                val drawCol = if (isRtl) (cols - 1 - c) else c
                val cx = drawCol * colW + colW / 2f
                headPaint.color = if (weekendCols.contains(c)) palette.weekend else palette.txtSec
                val label = headers[c]
                headPaint.getTextBounds(label, 0, label.length, bounds)
                canvas.drawText(label, cx, headerH / 2f - bounds.exactCenterY(), headPaint)
            }

            // Subtle divider
            val divPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = palette.stroke
                strokeWidth = 1.5f
            }
            canvas.drawLine(10f, headerH, w - 10f, headerH, divPaint)

            // Draw month days with crisp typography, holiday red highlight, and event/note dots
            val circleRadius = (cellMin * 0.43f)
            val dotRadius = (cellMin * 0.068f).coerceIn(3f, 6f)
            for (d in 1..daysInMonth) {
                val idx = startCol + (d - 1)
                val r = idx / cols
                val c = idx % cols
                val drawCol = if (isRtl) (cols - 1 - c) else c
                val cx = drawCol * colW + colW / 2f
                val cy = headerH + 3f + r * rowH + rowH / 2f
                val numStr = if (useFaDigits) SmartCalWidgetProvider.toFaDigits(d) else d.toString()

                val isToday = (d == todayDay)
                val isHoliday = holidayDays.contains(d) || weekendCols.contains(c)
                val isRemote = !isHoliday && remoteDays.contains(d)
                val remoteColor = if (Color.red(palette.txtPri) > 180) Color.parseColor("#FBBF24") else Color.parseColor("#D97706")
                val hasEvent = eventDays.contains(d)
                val hasNote = noteDays.contains(d)

                if (isToday) {
                    canvas.drawCircle(cx, cy, circleRadius, todayCirclePaint)
                    todayTextPaint.getTextBounds(numStr, 0, numStr.length, bounds)
                    val textOffsetY = if (hasEvent || hasNote) -dotRadius * 0.6f else 0f
                    canvas.drawText(numStr, cx, cy + textOffsetY - bounds.exactCenterY(), todayTextPaint)
                    if (hasEvent || hasNote) {
                        val whiteDot = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE }
                        canvas.drawCircle(cx, cy + circleRadius * 0.62f, dotRadius * 0.85f, whiteDot)
                    }
                } else {
                    dayPaint.color = when {
                        isHoliday -> palette.weekend
                        isRemote -> remoteColor
                        else -> palette.txtPri
                    }
                    dayPaint.getTextBounds(numStr, 0, numStr.length, bounds)
                    val textOffsetY = if (hasEvent || hasNote) -dotRadius * 0.7f else 0f
                    canvas.drawText(numStr, cx, cy + textOffsetY - bounds.exactCenterY(), dayPaint)

                    val dotY = cy + (cellMin * 0.34f)
                    eventDotPaint.color = when {
                        isHoliday -> palette.weekend
                        isRemote -> remoteColor
                        else -> palette.accent
                    }
                    if (hasEvent && hasNote) {
                        canvas.drawCircle(cx - dotRadius * 1.4f, dotY, dotRadius, eventDotPaint)
                        canvas.drawCircle(cx + dotRadius * 1.4f, dotY, dotRadius, noteDotPaint)
                    } else if (hasEvent) {
                        canvas.drawCircle(cx, dotY, dotRadius, eventDotPaint)
                    } else if (hasNote) {
                        canvas.drawCircle(cx, dotY, dotRadius, noteDotPaint)
                    }
                }
            }
            return bmp
        }

        private fun makeActionPi(context: Context, action: String, appWidgetId: Int, slotOffset: Int): PendingIntent {
            val i = Intent(context, SmartCalMonthWidgetProvider::class.java).apply {
                this.action = action
                putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId)
            }
            val reqCode = 64000 + (appWidgetId and 0x0FFF) * 4 + slotOffset
            return PendingIntent.getBroadcast(
                context, reqCode, i,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
        }

        private fun updateSingleWidget(context: Context, mgr: AppWidgetManager, appWidgetId: Int) {
            val prefs = context.getSharedPreferences(SmartCalWidgetProvider.PREFS, Context.MODE_PRIVATE)
            val calType = prefs.getString(SmartCalWidgetProvider.KEY_CAL, "jalali") ?: "jalali"
            val lang = prefs.getString(SmartCalWidgetProvider.KEY_LANG, "fa") ?: "fa"
            val monthOffset = prefs.getInt(offsetKeyFor(appWidgetId), prefs.getInt(KEY_MONTH_OFFSET, 0))
            val palette = SmartCalWidgetProvider.resolvePalette(context)

            val now = Calendar.getInstance()
            val curGy = now.get(Calendar.YEAR)
            val curGm = now.get(Calendar.MONTH) + 1
            val curGd = now.get(Calendar.DAY_OF_MONTH)
            val curJ = JalaliHelper.gregorianToJalali(curGy, curGm, curGd)

            val isGreg = (calType == "gregorian" || lang == "en")
            val isKu = (!isGreg && (calType == "kurdish" || lang == "ku"))
            val synced = loadSyncedData(context, isGreg)

            val firstDay = synced.firstDay // 0=Sat, 1=Sun, 2=Mon, ...
            val baseHeaders = when {
                isGreg -> EN_WD_SAT
                isKu -> KU_WD_SAT
                else -> FA_WD_SAT
            }
            val headers = Array(7) { c -> baseHeaders[(firstDay + c) % 7] }
            val weekendCols = mutableSetOf<Int>()
            for (c in 0 until 7) {
                val satIdx = (firstDay + c) % 7
                if (synced.weekends.contains(satIdx)) weekendCols.add(c)
            }

            val titleStr: String
            val startCol: Int
            val daysInMonth: Int
            val todayDay: Int
            val isRtl: Boolean
            val useFaDigits: Boolean
            val targetYear: Int
            val targetMonth: Int

            if (isGreg) {
                val targetCal = Calendar.getInstance().apply {
                    set(curGy, curGm - 1, 1)
                    add(Calendar.MONTH, monthOffset)
                }
                targetYear = targetCal.get(Calendar.YEAR)
                targetMonth = targetCal.get(Calendar.MONTH) + 1
                titleStr = "${SmartCalWidgetProvider.EN_MONTHS_FULL[(targetMonth - 1).coerceIn(0, 11)]} $targetYear"
                val dow = targetCal.get(Calendar.DAY_OF_WEEK) // Sun=1..Sat=7
                val satIdx = if (dow == Calendar.SATURDAY) 0 else dow
                startCol = ((satIdx - firstDay) % 7 + 7) % 7
                daysInMonth = JalaliHelper.gregorianMonthLength(targetYear, targetMonth)
                todayDay = if (targetYear == curGy && targetMonth == curGm) curGd else -1
                isRtl = false
                useFaDigits = false
            } else {
                val totalMonths = (curJ.year * 12) + (curJ.month - 1) + monthOffset
                targetYear = Math.floorDiv(totalMonths, 12)
                targetMonth = Math.floorMod(totalMonths, 12) + 1
                val firstG = JalaliHelper.jalaliToGregorian(targetYear, targetMonth, 1)
                val firstCal = Calendar.getInstance().apply { set(firstG.year, firstG.month - 1, firstG.day) }
                val dow = firstCal.get(Calendar.DAY_OF_WEEK)
                val satIdx = if (dow == Calendar.SATURDAY) 0 else dow
                startCol = ((satIdx - firstDay) % 7 + 7) % 7
                daysInMonth = JalaliHelper.jalaliMonthLength(targetYear, targetMonth)
                todayDay = if (targetYear == curJ.year && targetMonth == curJ.month) curJ.day else -1
                titleStr = if (isKu) {
                    val kuY = targetYear + 1321
                    "${SmartCalWidgetProvider.KU_MONTHS[(targetMonth - 1).coerceIn(0, 11)]} ${SmartCalWidgetProvider.toFaDigits(kuY)}"
                } else {
                    "${SmartCalWidgetProvider.FA_MONTHS[(targetMonth - 1).coerceIn(0, 11)]} ${SmartCalWidgetProvider.toFaDigits(targetYear)}"
                }
                isRtl = true
                useFaDigits = true
            }

            val holidayDays = mutableSetOf<Int>()
            val remoteDays = mutableSetOf<Int>()
            val eventDays = mutableSetOf<Int>()
            val noteDays = mutableSetOf<Int>()
            for (d in 1..daysInMonth) {
                val key = "$targetYear-$targetMonth-$d"
                if (synced.holidays.contains(key)) holidayDays.add(d)
                if (synced.remotes.contains(key)) remoteDays.add(d)
                if (synced.events.contains(key)) eventDays.add(d)
                if (synced.notes.contains(key)) noteDays.add(d)
            }

            // Compute DPI-aware compact canvas dimensions to stay well below Binder 1MB limit while remaining crisp
            val opts = mgr.getAppWidgetOptions(appWidgetId)
            val minW = opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 280).coerceAtLeast(180)
            val minH = opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 200).coerceAtLeast(130)
            val gridHdp = (minH - 46).coerceAtLeast(95)
            val density = context.resources.displayMetrics.density.coerceIn(1.5f, 2.25f)
            val canvasW = (minW * density).toInt().coerceIn(420, 680)
            val canvasH = ((canvasW.toFloat() * gridHdp.toFloat()) / minW.toFloat()).toInt().coerceIn(260, 520)

            val views = RemoteViews(context.packageName, R.layout.widget_smartcal_month)
            views.setImageViewBitmap(R.id.monthWidgetBg, SmartCalWidgetProvider.renderThemeCardBitmap(palette, 320, 260))
            views.setTextViewText(R.id.monthTitleBtn, titleStr)
            views.setTextColor(R.id.monthTitleBtn, palette.txtPri)
            views.setTextColor(R.id.monthPrevBtn, palette.txtSec)
            views.setTextColor(R.id.monthNextBtn, palette.txtSec)

            val gridBmp = renderMonthGridBitmap(
                palette, headers, isRtl, startCol, daysInMonth, todayDay,
                weekendCols, holidayDays, remoteDays, eventDays, noteDays, useFaDigits,
                canvasW, canvasH
            )
            views.setImageViewBitmap(R.id.monthGridImage, gridBmp)

            if (isRtl) {
                views.setOnClickPendingIntent(R.id.monthPrevBtn, makeActionPi(context, ACTION_NEXT_MONTH, appWidgetId, 1))
                views.setOnClickPendingIntent(R.id.monthNextBtn, makeActionPi(context, ACTION_PREV_MONTH, appWidgetId, 2))
            } else {
                views.setOnClickPendingIntent(R.id.monthPrevBtn, makeActionPi(context, ACTION_PREV_MONTH, appWidgetId, 1))
                views.setOnClickPendingIntent(R.id.monthNextBtn, makeActionPi(context, ACTION_NEXT_MONTH, appWidgetId, 2))
            }
            views.setOnClickPendingIntent(R.id.monthTitleBtn, makeActionPi(context, ACTION_RESET_TODAY, appWidgetId, 3))

            val openIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
                putExtra("widget_action", "open_today_details")
            }
            val openPi = PendingIntent.getActivity(
                context, 6474, openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.monthGridImage, openPi)

            mgr.updateAppWidget(appWidgetId, views)
        }
    }
}
