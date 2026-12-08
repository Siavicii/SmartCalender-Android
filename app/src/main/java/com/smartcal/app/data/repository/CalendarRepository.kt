package com.smartcal.app.data.repository

import com.smartcal.app.data.local.dao.CalendarEventDao
import com.smartcal.app.data.local.entity.CalendarEvent
import com.smartcal.app.utils.AppLogger
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class CalendarRepository @Inject constructor(
    private val eventDao: CalendarEventDao
) {
    
    fun getAllEvents(): Flow<List<CalendarEvent>> {
        return eventDao.getAllEvents()
            .catch { e ->
                AppLogger.logError(e as Exception, "CalendarRepository.getAllEvents")
                emit(emptyList())
            }
    }
    
    fun getEventsForDate(date: String): Flow<List<CalendarEvent>> {
        return eventDao.getEventsForDate(date)
            .catch { e ->
                AppLogger.logError(e as Exception, "CalendarRepository.getEventsForDate")
                emit(emptyList())
            }
    }
    
    suspend fun getEventsForGregorianDate(date: String): List<CalendarEvent> {
        return try {
            eventDao.getEventsForGregorianDate(date)
        } catch (e: Exception) {
            AppLogger.logError(e, "CalendarRepository.getEventsForGregorianDate")
            emptyList()
        }
    }
    
    suspend fun getUpcomingAlarmedEvents(): List<CalendarEvent> {
        return try {
            eventDao.getUpcomingAlarmedEvents()
        } catch (e: Exception) {
            AppLogger.logError(e, "CalendarRepository.getUpcomingAlarmedEvents")
            emptyList()
        }
    }
    
    suspend fun getEventById(id: Long): CalendarEvent? {
        return try {
            eventDao.getEventById(id)
        } catch (e: Exception) {
            AppLogger.logError(e, "CalendarRepository.getEventById")
            null
        }
    }
    
    suspend fun insertEvent(event: CalendarEvent): Long {
        return try {
            eventDao.insertEvent(event)
        } catch (e: Exception) {
            AppLogger.logError(e, "CalendarRepository.insertEvent")
            -1L
        }
    }
    
    suspend fun insertEvents(events: List<CalendarEvent>) {
        try {
            eventDao.insertEvents(events)
        } catch (e: Exception) {
            AppLogger.logError(e, "CalendarRepository.insertEvents")
        }
    }
    
    suspend fun updateEvent(event: CalendarEvent) {
        try {
            eventDao.updateEvent(event.copy(updatedAt = System.currentTimeMillis()))
        } catch (e: Exception) {
            AppLogger.logError(e, "CalendarRepository.updateEvent")
        }
    }
    
    suspend fun deleteEvent(event: CalendarEvent) {
        try {
            eventDao.deleteEvent(event)
        } catch (e: Exception) {
            AppLogger.logError(e, "CalendarRepository.deleteEvent")
        }
    }
    
    suspend fun deleteEventById(id: Long) {
        try {
            eventDao.deleteEventById(id)
        } catch (e: Exception) {
            AppLogger.logError(e, "CalendarRepository.deleteEventById")
        }
    }
    
    suspend fun deleteAllEvents() {
        try {
            eventDao.deleteAllEvents()
        } catch (e: Exception) {
            AppLogger.logError(e, "CalendarRepository.deleteAllEvents")
        }
    }
    
    suspend fun getEventCountForDate(date: String): Int {
        return try {
            eventDao.getEventCountForDate(date)
        } catch (e: Exception) {
            AppLogger.logError(e, "CalendarRepository.getEventCountForDate")
            0
        }
    }
}
