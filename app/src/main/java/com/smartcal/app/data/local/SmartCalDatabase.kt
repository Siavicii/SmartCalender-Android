package com.smartcal.app.data.local

import androidx.room.Database
import androidx.room.RoomDatabase
import com.smartcal.app.data.local.dao.CalendarEventDao
import com.smartcal.app.data.local.entity.CalendarEvent

@Database(
    entities = [CalendarEvent::class],
    version = 1,
    exportSchema = false
)
abstract class SmartCalDatabase : RoomDatabase() {
    abstract fun calendarEventDao(): CalendarEventDao
}
