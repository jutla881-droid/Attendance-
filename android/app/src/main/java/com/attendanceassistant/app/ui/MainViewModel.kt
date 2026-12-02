package com.attendanceassistant.app.ui

import android.app.Application
import android.content.Intent
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.attendanceassistant.app.AttendanceAssistantApp
import com.attendanceassistant.app.automation.AttendanceAlarmScheduler
import com.attendanceassistant.app.automation.AutomationCoordinator
import com.attendanceassistant.app.data.db.ActivityLogEntity
import com.attendanceassistant.app.data.db.TriggerSource
import com.attendanceassistant.app.data.prefs.ScheduleConfig
import com.attendanceassistant.app.permissions.PermissionStatus
import com.attendanceassistant.app.permissions.PermissionStatusChecker
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.time.DayOfWeek
import java.time.ZonedDateTime
import java.time.format.DateTimeFormatter

data class InstalledAppInfo(
    val packageName: String,
    val label: String
)

class MainViewModel(application: Application) : AndroidViewModel(application) {

    private val app = application as AttendanceAssistantApp
    private val prefs = app.securePrefs
    private val logDao = app.database.activityLogDao()

    private val _config = MutableStateFlow(prefs.loadConfig())
    val config: StateFlow<ScheduleConfig> = _config.asStateFlow()

    private val _permissions = MutableStateFlow(PermissionStatusChecker.checkAll(application))
    val permissions: StateFlow<PermissionStatus> = _permissions.asStateFlow()

    private val _installedApps = MutableStateFlow<List<InstalledAppInfo>>(emptyList())
    val installedApps: StateFlow<List<InstalledAppInfo>> = _installedApps.asStateFlow()

    private val _nextTriggerDisplay = MutableStateFlow<String?>(null)
    val nextTriggerDisplay: StateFlow<String?> = _nextTriggerDisplay.asStateFlow()

    val activityLogs: StateFlow<List<ActivityLogEntity>> = logDao.observeAll()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    init {
        refreshNextTriggerSummary(_config.value)
        loadInstalledApps()
    }

    fun refreshPermissions() {
        val status = PermissionStatusChecker.checkAll(getApplication())
        _permissions.value = status
        if (_config.value.masterEnabled && status.exactAlarmGranted) {
            AttendanceAlarmScheduler.scheduleNext(getApplication(), _config.value)
            refreshNextTriggerSummary(_config.value)
        }
    }

    fun updateMasterEnabled(enabled: Boolean) {
        updateConfig { it.copy(masterEnabled = enabled) }
    }

    fun updateTargetPackage(packageName: String, label: String = "") {
        updateConfig {
            it.copy(
                targetPackageName = packageName,
                targetAppLabel = label.ifBlank { packageName }
            )
        }
    }

    fun updateScheduledTime(hour: Int, minute: Int) {
        updateConfig { it.copy(hour = hour, minute = minute) }
    }

    fun toggleActiveDay(day: DayOfWeek) {
        updateConfig { current ->
            val updated = current.activeDays.toMutableSet()
            if (!updated.add(day)) {
                updated.remove(day)
            }
            current.copy(activeDays = updated)
        }
    }

    fun updateCredentials(username: String, password: String) {
        updateConfig { it.copy(username = username, password = password) }
    }

    fun clearCredentials() {
        prefs.clearCredentials()
        _config.value = _config.value.copy(username = "", password = "")
    }

    fun updateMatchLabels(loginLabels: String, attendanceLabels: String) {
        updateConfig {
            it.copy(
                loginButtonLabels = loginLabels,
                attendanceButtonLabels = attendanceLabels
            )
        }
    }

    fun triggerTestRunNow() {
        AutomationCoordinator.startRun(
            context = getApplication(),
            config = _config.value,
            triggerSource = TriggerSource.MANUAL_TEST
        )
    }

    fun clearActivityLogs() {
        viewModelScope.launch(Dispatchers.IO) {
            logDao.clearAll()
        }
    }

    private fun updateConfig(transform: (ScheduleConfig) -> ScheduleConfig) {
        val next = transform(_config.value)
        _config.value = next
        prefs.saveConfig(next)

        if (next.masterEnabled) {
            AttendanceAlarmScheduler.scheduleNext(getApplication(), next)
        } else {
            AttendanceAlarmScheduler.cancel(getApplication())
        }
        refreshNextTriggerSummary(next)
    }

    private fun refreshNextTriggerSummary(config: ScheduleConfig) {
        if (!config.masterEnabled) {
            _nextTriggerDisplay.value = null
            return
        }
        val nextTime: ZonedDateTime? = AttendanceAlarmScheduler.computeNextTriggerTime(config)
        _nextTriggerDisplay.value = nextTime?.format(
            DateTimeFormatter.ofPattern("EEE, MMM d 'at' hh:mm a")
        )
    }

    private fun loadInstalledApps() {
        viewModelScope.launch(Dispatchers.IO) {
            val pm = getApplication<Application>().packageManager
            val launcherIntent = Intent(Intent.ACTION_MAIN).apply {
                addCategory(Intent.CATEGORY_LAUNCHER)
            }
            val resolved = pm.queryIntentActivities(launcherIntent, 0)
                .map { info ->
                    InstalledAppInfo(
                        packageName = info.activityInfo.packageName,
                        label = info.loadLabel(pm).toString()
                    )
                }
                .distinctBy { it.packageName }
                .filter { it.packageName != getApplication<Application>().packageName }
                .sortedBy { it.label.lowercase() }

            _installedApps.value = resolved
        }
    }
}
