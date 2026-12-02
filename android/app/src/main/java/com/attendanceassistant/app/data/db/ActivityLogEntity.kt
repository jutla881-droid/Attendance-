package com.attendanceassistant.app.data.db

import androidx.room.Entity
import androidx.room.PrimaryKey

enum class RunStatus {
    SUCCESS,
    FAILED,
    NEEDS_MANUAL_ACTION
}

enum class TriggerSource {
    SCHEDULED_ALARM,
    MANUAL_TEST
}

@Entity(tableName = "activity_logs")
data class ActivityLogEntity(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0L,
    val timestampMillis: Long = System.currentTimeMillis(),
    val targetPackage: String,
    val triggerSource: TriggerSource,
    val status: RunStatus,
    val reason: String
)
