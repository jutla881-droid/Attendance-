package com.attendanceassistant.app.automation

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import com.attendanceassistant.app.data.prefs.SecurePreferencesStore

/**
 * Restores scheduled exact alarms after device reboot, system time change,
 * or when the user grants SCHEDULE_EXACT_ALARM permission.
 */
class BootCompletedReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent?) {
        val action = intent?.action ?: return
        val supportedActions = setOf(
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_LOCKED_BOOT_COMPLETED,
            Intent.ACTION_TIME_SET,
            Intent.ACTION_TIMEZONE_CHANGED,
            "android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED"
        )
        if (action !in supportedActions) return

        val appContext = context.applicationContext
        val config = SecurePreferencesStore(appContext).loadConfig()
        if (config.masterEnabled) {
            AttendanceAlarmScheduler.scheduleNext(appContext, config)
        }
    }
}
