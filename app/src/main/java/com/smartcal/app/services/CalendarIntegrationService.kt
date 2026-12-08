package com.smartcal.app.services

import android.Manifest
import android.app.Activity
import android.content.ContentValues
import android.content.Context
import android.provider.CalendarContract
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import com.smartcal.app.utils.AppLogger
import org.json.JSONArray
import org.json.JSONObject
import java.util.TimeZone
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class CalendarIntegrationService @Inject constructor() {
    
    companion object {
        const val REQUEST_CODE = 1004
        private const val MAX_EVENTS = 300
    }
    
    fun hasPermission(context: Context): Boolean {
        val read = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.READ_CALENDAR
        ) == android.content.pm.PackageManager.PERMISSION_GRANTED
        
        val write = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.WRITE_CALENDAR
        ) == android.content.pm.PackageManager.PERMISSION_GRANTED
        
        return read && write
    }
    
    fun requestPermission(activity: Activity) {
        ActivityCompat.requestPermissions(
            activity,
            arrayOf(
                Manifest.permission.READ_CALENDAR,
                Manifest.permission.WRITE_CALENDAR
            ),
            REQUEST_CODE
        )
    }
    
    fun getEvents(context: Context, startMs: Long, endMs: Long): String {
        if (!hasPermission(context)) return "[]"
        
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
            
            context.contentResolver.query(
                builder.build(),
                proj,
                null,
                null,
                "${CalendarContract.Instances.BEGIN} ASC"
            )?.use { cursor ->
                var count = 0
                while (cursor.moveToNext() && count < MAX_EVENTS) {
                    val obj = JSONObject()
                    obj.put("title", cursor.getString(0) ?: "")
                    obj.put("startMs", cursor.getLong(1))
                    obj.put("endMs", cursor.getLong(2))
                    obj.put("allDay", cursor.getInt(3) == 1)
                    obj.put("calendarName", cursor.getString(4) ?: "Google")
                    arr.put(obj)
                    count++
                }
            }
        } catch (e: Exception) {
            AppLogger.logError(e, "CalendarIntegrationService.getEvents")
        }
        
        return arr.toString()
    }
    
    fun addEvent(
        context: Context,
        title: String,
        description: String,
        startMs: Long,
        endMs: Long,
        allDay: Boolean
    ): Boolean {
        if (!hasPermission(context)) return false
        
        return try {
            val calId = getPrimaryCalendarId(context) ?: return false
            
            val values = ContentValues().apply {
                put(CalendarContract.Events.CALENDAR_ID, calId)
                put(CalendarContract.Events.TITLE, title)
                put(CalendarContract.Events.DESCRIPTION, description)
                put(CalendarContract.Events.DTSTART, startMs)
                put(CalendarContract.Events.DTEND, if (endMs > startMs) endMs else startMs + 3600000L)
                put(CalendarContract.Events.ALL_DAY, if (allDay) 1 else 0)
                put(CalendarContract.Events.EVENT_TIMEZONE, TimeZone.getDefault().id)
            }
            
            val uri = context.contentResolver.insert(CalendarContract.Events.CONTENT_URI, values)
            uri != null
        } catch (e: Exception) {
            AppLogger.logError(e, "CalendarIntegrationService.addEvent")
            false
        }
    }
    
    private fun getPrimaryCalendarId(context: Context): Long? {
        return try {
            val proj = arrayOf(
                CalendarContract.Calendars._ID,
                CalendarContract.Calendars.IS_PRIMARY
            )
            val sel = "${CalendarContract.Calendars.VISIBLE} = 1 AND " +
                    "${CalendarContract.Calendars.CALENDAR_ACCESS_LEVEL} >= ${CalendarContract.Calendars.CAL_ACCESS_CONTRIBUTOR}"
            
            context.contentResolver.query(
                CalendarContract.Calendars.CONTENT_URI,
                proj,
                sel,
                null,
                "${CalendarContract.Calendars.IS_PRIMARY} DESC"
            )?.use { cursor ->
                if (cursor.moveToFirst()) {
                    cursor.getLong(0)
                } else {
                    null
                }
            }
        } catch (e: Exception) {
            AppLogger.logError(e, "CalendarIntegrationService.getPrimaryCalendarId")
            null
        }
    }
}
