package com.attendanceassistant.app.automation

import android.app.KeyguardManager
import android.content.Context
import android.content.Intent
import com.attendanceassistant.app.data.db.ActivityLogEntity
import com.attendanceassistant.app.data.db.AppDatabase
import com.attendanceassistant.app.data.db.RunStatus
import com.attendanceassistant.app.data.db.TriggerSource
import com.attendanceassistant.app.data.prefs.ScheduleConfig
import com.attendanceassistant.app.notifications.NotificationHelper
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class ActiveAutomationSession(
    val targetPackage: String,
    val targetAppLabel: String,
    val triggerSource: TriggerSource,
    val loginLabels: List<String>,
    val attendanceLabels: List<String>,
    val username: String,
    val password: String,
    val startedAtMillis: Long = System.currentTimeMillis(),
    var credentialsFilled: Boolean = false,
    var loginClicked: Boolean = false
)

/**
 * Coordinates the lifecycle of a single automation run between AlarmReceiver,
 * MainViewModel ("Test Run Now"), and AttendanceAccessibilityService.
 */
object AutomationCoordinator {

    const val TIMEOUT_MILLIS = 15_000L

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private var timeoutJob: Job? = null

    private val _activeSession = MutableStateFlow<ActiveAutomationSession?>(null)
    val activeSession: StateFlow<ActiveAutomationSession?> = _activeSession.asStateFlow()

    fun startRun(
        context: Context,
        config: ScheduleConfig,
        triggerSource: TriggerSource
    ) {
        val appContext = context.applicationContext
        val targetPkg = config.targetPackageName.trim()

        if (targetPkg.isEmpty()) {
            finishRun(
                context = appContext,
                targetPackage = "(none)",
                triggerSource = triggerSource,
                status = RunStatus.FAILED,
                reason = "No target app package configured."
            )
            return
        }

        // Guardrail 1: Stop safely if device screen is locked
        val keyguard = appContext.getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager
        if (keyguard.isKeyguardLocked) {
            NotificationHelper.showManualActionNotification(
                context = appContext,
                targetPackage = targetPkg,
                reason = "Device screen was locked at check-in time."
            )
            finishRun(
                context = appContext,
                targetPackage = targetPkg,
                triggerSource = triggerSource,
                status = RunStatus.NEEDS_MANUAL_ACTION,
                reason = "Stopped safely: device screen is locked. High-priority notification sent."
            )
            return
        }

        val launchIntent = appContext.packageManager.getLaunchIntentForPackage(targetPkg)
        if (launchIntent == null) {
            NotificationHelper.showManualActionNotification(
                context = appContext,
                targetPackage = targetPkg,
                reason = "Target app ($targetPkg) could not be launched."
            )
            finishRun(
                context = appContext,
                targetPackage = targetPkg,
                triggerSource = triggerSource,
                status = RunStatus.FAILED,
                reason = "Installed app not found or has no launchable activity for $targetPkg."
            )
            return
        }

        val session = ActiveAutomationSession(
            targetPackage = targetPkg,
            targetAppLabel = config.targetAppLabel.ifBlank { targetPkg },
            triggerSource = triggerSource,
            loginLabels = config.parsedLoginLabels(),
            attendanceLabels = config.parsedAttendanceLabels(),
            username = config.username,
            password = config.password
        )
        _activeSession.value = session

        // Guardrail 2: 15-second hard timeout watchdog
        timeoutJob?.cancel()
        timeoutJob = scope.launch {
            delay(TIMEOUT_MILLIS)
            val current = _activeSession.value
            if (current === session) {
                NotificationHelper.showManualActionNotification(
                    context = appContext,
                    targetPackage = targetPkg,
                    reason = "Expected attendance button was not found within 15 seconds."
                )
                finishRun(
                    context = appContext,
                    targetPackage = targetPkg,
                    triggerSource = triggerSource,
                    status = RunStatus.NEEDS_MANUAL_ACTION,
                    reason = "Timed out after 15s waiting for attendance button. Notification sent."
                )
            }
        }

        launchIntent.addFlags(
            Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED
        )
        appContext.startActivity(launchIntent)
    }

    fun completeSession(
        context: Context,
        status: RunStatus,
        reason: String,
        notifyManualAction: Boolean = false
    ) {
        val current = _activeSession.value ?: return
        timeoutJob?.cancel()
        timeoutJob = null
        _activeSession.value = null

        val appContext = context.applicationContext
        if (notifyManualAction) {
            NotificationHelper.showManualActionNotification(
                context = appContext,
                targetPackage = current.targetPackage,
                reason = reason
            )
        } else if (status == RunStatus.SUCCESS) {
            NotificationHelper.showSuccessNotification(
                context = appContext,
                targetAppName = current.targetAppLabel
            )
        }

        scope.launch {
            AppDatabase.getInstance(appContext).activityLogDao().insert(
                ActivityLogEntity(
                    targetPackage = current.targetPackage,
                    triggerSource = current.triggerSource,
                    status = status,
                    reason = reason
                )
            )
        }
    }

    private fun finishRun(
        context: Context,
        targetPackage: String,
        triggerSource: TriggerSource,
        status: RunStatus,
        reason: String
    ) {
        timeoutJob?.cancel()
        timeoutJob = null
        _activeSession.value = null

        scope.launch {
            AppDatabase.getInstance(context).activityLogDao().insert(
                ActivityLogEntity(
                    targetPackage = targetPackage,
                    triggerSource = triggerSource,
                    status = status,
                    reason = reason
                )
            )
        }
    }
}
