package com.attendanceassistant.app.data.db

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.TypeConverter
import androidx.room.TypeConverters

class Converters {
    @TypeConverter
    fun fromRunStatus(value: RunStatus): String = value.name

    @TypeConverter
    fun toRunStatus(value: String): RunStatus = RunStatus.valueOf(value)

    @TypeConverter
    fun fromTriggerSource(value: TriggerSource): String = value.name

    @TypeConverter
    fun toTriggerSource(value: String): TriggerSource = TriggerSource.valueOf(value)
}

@Database(
    entities = [ActivityLogEntity::class],
    version = 1,
    exportSchema = false
)
@TypeConverters(Converters::class)
abstract class AppDatabase : RoomDatabase() {

    abstract fun activityLogDao(): ActivityLogDao

    companion object {
        @Volatile
        private var INSTANCE: AppDatabase? = null

        fun getInstance(context: Context): AppDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    AppDatabase::class.java,
                    "attendance_assistant.db"
                ).build().also { INSTANCE = it }
            }
        }
    }
}
