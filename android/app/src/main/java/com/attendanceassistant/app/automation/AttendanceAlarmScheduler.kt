package com.attendanceassistant.app.automation

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import com.attendanceassistant.app.data.prefs.ScheduleConfig
import java.time.ZonedDateTime

object AttendanceAlarmScheduler {

    private const val REQUEST_CODE_EXACT_ALARM = 1001

    /**
     * Computes the next exact trigger timestamp matching the user's configured
     * hour, minute, and active days (Mon–Sun), then registers an exact alarm.
     *
     * @return trigger epoch millis, or null if scheduling is disabled or permission is missing.
     */
    fun scheduleNext(context: Context, config: ScheduleConfig): Long? {
        cancel(context)

        if (!config.masterEnabled || config.activeDays.isEmpty() || config.targetPackageName.isBlank()) {
            return null
        }

        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !alarmManager.canScheduleExactAlarms()) {
            return null
        }

        val nextTrigger = computeNextTriggerTime(config) ?: return null
        val triggerMillis = nextTrigger.toInstant().toEpochMilli()

        val intent = Intent(context, AttendanceAlarmReceiver::class.java)
        val pendingIntent = PendingIntent.getBroadcast(
            context,
            REQUEST_CODE_EXACT_ALARM,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        alarmManager.setExactAndAllowWhileIdle(
            AlarmManager.RTC_WAKEUP,
            triggerMillis,
            pendingIntent
        )
        return triggerMillis
    }

    fun cancel(context: Context) {
        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val intent = Intent(context, AttendanceAlarmReceiver::class.java)
        val pendingIntent = PendingIntent.getBroadcast(
            context,
            REQUEST_CODE_EXACT_ALARM,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        alarmManager.cancel(pendingIntent)
    }

    fun computeNextTriggerTime(config: ScheduleConfig, now: ZonedDateTime = ZonedDateTime.now()): ZonedDateTime? {
        if (config.activeDays.isEmpty()) return null

        for (dayOffset in 0L..7L) {
            val candidate = now
                .plusDays(dayOffset)
                .withHour(config.hour)
                .withMinute(config.minute)
                .withSecond(0)
                .withNano(0)

            if (candidate.dayOfWeek in config.activeDays && candidate.isAfter(now)) {
                return candidate
            }
        }
        return null
    }
}
