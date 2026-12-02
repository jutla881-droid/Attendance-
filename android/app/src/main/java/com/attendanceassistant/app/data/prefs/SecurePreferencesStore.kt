package com.attendanceassistant.app.data.prefs

import android.content.Context
import android.content.SharedPreferences
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import java.time.DayOfWeek

data class ScheduleConfig(
    val masterEnabled: Boolean = false,
    val targetPackageName: String = "",
    val targetAppLabel: String = "",
    val hour: Int = 9,
    val minute: Int = 0,
    val activeDays: Set<DayOfWeek> = setOf(
        DayOfWeek.MONDAY,
        DayOfWeek.TUESDAY,
        DayOfWeek.WEDNESDAY,
        DayOfWeek.THURSDAY,
        DayOfWeek.FRIDAY
    ),
    val username: String = "",
    val password: String = "",
    val loginButtonLabels: String = "Sign In, Login, Log In, Continue",
    val attendanceButtonLabels: String = "Mark Attendance, Check In, Clock In, Punch In"
) {
    fun parsedLoginLabels(): List<String> = loginButtonLabels
        .split(",")
        .map { it.trim() }
        .filter { it.isNotEmpty() }

    fun parsedAttendanceLabels(): List<String> = attendanceButtonLabels
        .split(",")
        .map { it.trim() }
        .filter { it.isNotEmpty() }
}

/**
 * Persists schedule preferences and optional credentials using Android Keystore
 * AES256-GCM backed EncryptedSharedPreferences.
 */
class SecurePreferencesStore(context: Context) {

    private val masterKey: MasterKey = MasterKey.Builder(context)
        .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
        .build()

    private val encryptedPrefs: SharedPreferences = EncryptedSharedPreferences.create(
        context,
        FILE_NAME,
        masterKey,
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
    )

    fun loadConfig(): ScheduleConfig {
        val rawDays = encryptedPrefs.getStringSet(KEY_ACTIVE_DAYS, null)
        val parsedDays = rawDays
            ?.mapNotNull { runCatching { DayOfWeek.valueOf(it) }.getOrNull() }
            ?.toSet()
            ?: setOf(
                DayOfWeek.MONDAY,
                DayOfWeek.TUESDAY,
                DayOfWeek.WEDNESDAY,
                DayOfWeek.THURSDAY,
                DayOfWeek.FRIDAY
            )

        return ScheduleConfig(
            masterEnabled = encryptedPrefs.getBoolean(KEY_MASTER_ENABLED, false),
            targetPackageName = encryptedPrefs.getString(KEY_TARGET_PACKAGE, "").orEmpty(),
            targetAppLabel = encryptedPrefs.getString(KEY_TARGET_LABEL, "").orEmpty(),
            hour = encryptedPrefs.getInt(KEY_HOUR, 9),
            minute = encryptedPrefs.getInt(KEY_MINUTE, 0),
            activeDays = parsedDays,
            username = encryptedPrefs.getString(KEY_USERNAME, "").orEmpty(),
            password = encryptedPrefs.getString(KEY_PASSWORD, "").orEmpty(),
            loginButtonLabels = encryptedPrefs.getString(
                KEY_LOGIN_LABELS,
                "Sign In, Login, Log In, Continue"
            ).orEmpty(),
            attendanceButtonLabels = encryptedPrefs.getString(
                KEY_ATTENDANCE_LABELS,
                "Mark Attendance, Check In, Clock In, Punch In"
            ).orEmpty()
        )
    }

    fun saveConfig(config: ScheduleConfig) {
        encryptedPrefs.edit()
            .putBoolean(KEY_MASTER_ENABLED, config.masterEnabled)
            .putString(KEY_TARGET_PACKAGE, config.targetPackageName.trim())
            .putString(KEY_TARGET_LABEL, config.targetAppLabel.trim())
            .putInt(KEY_HOUR, config.hour)
            .putInt(KEY_MINUTE, config.minute)
            .putStringSet(KEY_ACTIVE_DAYS, config.activeDays.map { it.name }.toSet())
            .putString(KEY_USERNAME, config.username)
            .putString(KEY_PASSWORD, config.password)
            .putString(KEY_LOGIN_LABELS, config.loginButtonLabels)
            .putString(KEY_ATTENDANCE_LABELS, config.attendanceButtonLabels)
            .apply()
    }

    fun clearCredentials() {
        encryptedPrefs.edit()
            .remove(KEY_USERNAME)
            .remove(KEY_PASSWORD)
            .apply()
    }

    companion object {
        private const val FILE_NAME = "attendance_assistant_secure_prefs"
        private const val KEY_MASTER_ENABLED = "master_enabled"
        private const val KEY_TARGET_PACKAGE = "target_package"
        private const val KEY_TARGET_LABEL = "target_app_label"
        private const val KEY_HOUR = "schedule_hour"
        private const val KEY_MINUTE = "schedule_minute"
        private const val KEY_ACTIVE_DAYS = "active_days"
        private const val KEY_USERNAME = "cred_username"
        private const val KEY_PASSWORD = "cred_password"
        private const val KEY_LOGIN_LABELS = "login_labels"
        private const val KEY_ATTENDANCE_LABELS = "attendance_labels"
    }
}
