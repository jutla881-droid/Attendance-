package com.attendanceassistant.app

import android.app.Application
import com.attendanceassistant.app.data.db.AppDatabase
import com.attendanceassistant.app.data.prefs.SecurePreferencesStore
import com.attendanceassistant.app.notifications.NotificationHelper

class AttendanceAssistantApp : Application() {

    lateinit var database: AppDatabase
        private set

    lateinit var securePrefs: SecurePreferencesStore
        private set

    override fun onCreate() {
        super.onCreate()
        database = AppDatabase.getInstance(this)
        securePrefs = SecurePreferencesStore(this)
        NotificationHelper.createChannels(this)
    }
}
