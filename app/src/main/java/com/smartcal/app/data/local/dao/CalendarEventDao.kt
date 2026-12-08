package com.smartcal.app.data.local.dao

import androidx.room.*
import com.smartcal.app.data.local.entity.CalendarEvent
import kotlinx.coroutines.flow.Flow

@Dao
interface CalendarEventDao {
    
    @Query("SELECT * FROM calendar_events ORDER BY dateGregorian DESC, createdAt DESC")
    fun getAllEvents(): Flow<List<CalendarEvent>>
    
    @Query("SELECT * FROM calendar_events WHERE dateJalali = :date ORDER BY createdAt DESC")
    fun getEventsForDate(date: String): Flow<List<CalendarEvent>>
    
    @Query("SELECT * FROM calendar_events WHERE dateGregorian = :date ORDER BY createdAt DESC")
    suspend fun getEventsForGregorianDate(date: String): List<CalendarEvent>
    
    @Query("SELECT * FROM calendar_events WHERE alarmTime > 0 AND isCompleted = 0 ORDER BY alarmTime ASC")
    suspend fun getUpcomingAlarmedEvents(): List<CalendarEvent>
    
    @Query("SELECT * FROM calendar_events WHERE id = :id")
    suspend fun getEventById(id: Long): CalendarEvent?
    
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertEvent(event: CalendarEvent): Long
    
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertEvents(events: List<CalendarEvent>)
    
    @Update
    suspend fun updateEvent(event: CalendarEvent)
    
    @Delete
    suspend fun deleteEvent(event: CalendarEvent)
    
    @Query("DELETE FROM calendar_events WHERE id = :id")
    suspend fun deleteEventById(id: Long)
    
    @Query("DELETE FROM calendar_events")
    suspend fun deleteAllEvents()
    
    @Query("SELECT COUNT(*) FROM calendar_events WHERE dateJalali = :date")
    suspend fun getEventCountForDate(date: String): Int
}
