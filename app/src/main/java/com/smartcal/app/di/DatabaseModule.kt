package com.smartcal.app.di

import android.content.Context
import androidx.room.Room
import com.smartcal.app.data.local.SmartCalDatabase
import com.smartcal.app.data.local.dao.CalendarEventDao
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.android.qualifiers.ApplicationContext
import dagger.hilt.components.SingletonComponent
import javax.inject.Singleton

@Module
@InstallIn(SingletonComponent::class)
object DatabaseModule {
    
    @Provides
    @Singleton
    fun provideDatabase(@ApplicationContext context: Context): SmartCalDatabase {
        return Room.databaseBuilder(
            context,
            SmartCalDatabase::class.java,
            "smartcal_database"
        )
            .fallbackToDestructiveMigration()
            .build()
    }
    
    @Provides
    fun provideCalendarEventDao(database: SmartCalDatabase): CalendarEventDao {
        return database.calendarEventDao()
    }
}
