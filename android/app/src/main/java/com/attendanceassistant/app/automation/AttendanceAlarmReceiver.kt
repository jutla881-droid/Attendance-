package com.attendanceassistant.app.automation

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.PowerManager
import com.attendanceassistant.app.data.db.TriggerSource
import com.attendanceassistant.app.data.prefs.SecurePreferencesStore

class AttendanceAlarmReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent?) {
        val appContext = context.applicationContext
        val powerManager = appContext.getSystemService(Context.POWER_SERVICE) as PowerManager

        // Briefly hold a partial wake lock while launching the target app
        val wakeLock = powerManager.newWakeLock(
            PowerManager.PARTIAL_WAKE_LOCK,
            "AttendanceAssistant::ExactAlarmWakeLock"
        )
        wakeLock.acquire(10_000L)

        try {
            val store = SecurePreferencesStore(appContext)
            val config = store.loadConfig()

            if (config.masterEnabled) {
                AutomationCoordinator.startRun(
                    context = appContext,
                    config = config,
                    triggerSource = TriggerSource.SCHEDULED_ALARM
                )
                // Immediately schedule the next active day's exact alarm
                AttendanceAlarmScheduler.scheduleNext(appContext, config)
            }
        } finally {
            if (wakeLock.isHeld) {
                wakeLock.release()
            }
        }
    }
}
