package com.smartcal.app.data.local.entity

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "calendar_events")
data class CalendarEvent(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0,
    val title: String,
    val description: String = "",
    val dateJalali: String, // Format: YYYY/MM/DD
    val dateGregorian: String, // Format: YYYY-MM-DD
    val alarmTime: Long = 0, // Timestamp in millis, 0 means no alarm
    val isCompleted: Boolean = false,
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis()
)
