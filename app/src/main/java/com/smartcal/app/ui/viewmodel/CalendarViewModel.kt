package com.smartcal.app.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.smartcal.app.data.local.entity.CalendarEvent
import com.smartcal.app.data.repository.CalendarRepository
import com.smartcal.app.utils.AppLogger
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch
import javax.inject.Inject

sealed class CalendarUiState {
    object Loading : CalendarUiState()
    data class Success(val events: List<CalendarEvent>) : CalendarUiState()
    data class Error(val message: String) : CalendarUiState()
}

@HiltViewModel
class CalendarViewModel @Inject constructor(
    private val repository: CalendarRepository
) : ViewModel() {
    
    private val _uiState = MutableStateFlow<CalendarUiState>(CalendarUiState.Loading)
    val uiState: StateFlow<CalendarUiState> = _uiState.asStateFlow()
    
    private val _selectedDate = MutableStateFlow("")
    val selectedDate: StateFlow<String> = _selectedDate.asStateFlow()
    
    init {
        AppLogger.d("CalendarViewModel", "ViewModel initialized")
        loadAllEvents()
    }
    
    fun loadAllEvents() {
        viewModelScope.launch {
            repository.getAllEvents()
                .catch { e ->
                    AppLogger.logError(e as Exception, "CalendarViewModel.loadAllEvents")
                    _uiState.value = CalendarUiState.Error(e.message ?: "Unknown error")
                }
                .collect { events ->
                    _uiState.value = CalendarUiState.Success(events)
                    AppLogger.d("CalendarViewModel", "Loaded ${events.size} events")
                }
        }
    }
    
    fun loadEventsForDate(date: String) {
        _selectedDate.value = date
        viewModelScope.launch {
            repository.getEventsForDate(date)
                .catch { e ->
                    AppLogger.logError(e as Exception, "CalendarViewModel.loadEventsForDate")
                    _uiState.value = CalendarUiState.Error(e.message ?: "Unknown error")
                }
                .collect { events ->
                    _uiState.value = CalendarUiState.Success(events)
                    AppLogger.d("CalendarViewModel", "Loaded ${events.size} events for $date")
                }
        }
    }
    
    fun insertEvent(event: CalendarEvent) {
        viewModelScope.launch {
            val id = repository.insertEvent(event)
            if (id > 0) {
                AppLogger.d("CalendarViewModel", "Event inserted with id: $id")
            } else {
                AppLogger.e("CalendarViewModel", "Failed to insert event")
            }
        }
    }
    
    fun updateEvent(event: CalendarEvent) {
        viewModelScope.launch {
            repository.updateEvent(event)
            AppLogger.d("CalendarViewModel", "Event updated: ${event.id}")
        }
    }
    
    fun deleteEvent(event: CalendarEvent) {
        viewModelScope.launch {
            repository.deleteEvent(event)
            AppLogger.d("CalendarViewModel", "Event deleted: ${event.id}")
        }
    }
    
    fun deleteEventById(id: Long) {
        viewModelScope.launch {
            repository.deleteEventById(id)
            AppLogger.d("CalendarViewModel", "Event deleted by id: $id")
        }
    }
    
    fun getUpcomingAlarmedEvents(callback: (List<CalendarEvent>) -> Unit) {
        viewModelScope.launch {
            val events = repository.getUpcomingAlarmedEvents()
            callback(events)
            AppLogger.d("CalendarViewModel", "Found ${events.size} upcoming alarmed events")
        }
    }
    
    fun getEventCountForDate(date: String, callback: (Int) -> Unit) {
        viewModelScope.launch {
            val count = repository.getEventCountForDate(date)
            callback(count)
        }
    }
}
