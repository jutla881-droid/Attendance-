package com.attendanceassistant.app.automation

import android.accessibilityservice.AccessibilityService
import android.app.KeyguardManager
import android.content.Context
import android.os.Bundle
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import com.attendanceassistant.app.data.db.RunStatus

/**
 * Monitors the configured target attendance app ONLY while an active
 * scheduled or manual test session is running in [AutomationCoordinator].
 *
 * Safety guardrails:
 * 1. Stops immediately if the Keyguard lock screen is active.
 * 2. Stops immediately if an OTP, 2FA, or Biometric prompt is detected.
 * 3. Bounded by a hard 15-second timeout managed by [AutomationCoordinator].
 */
class AttendanceAccessibilityService : AccessibilityService() {

    private val securityPromptKeywords = listOf(
        "otp",
        "one-time",
        "verification code",
        "verify your identity",
        "two-factor",
        "2fa",
        "authenticator",
        "biometric",
        "fingerprint",
        "face unlock",
        "touch sensor",
        "use screen lock"
    )

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        val session = AutomationCoordinator.activeSession.value ?: return
        if (event == null) return

        // Safety check 1: Device became locked mid-run
        val keyguard = getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager
        if (keyguard.isKeyguardLocked) {
            AutomationCoordinator.completeSession(
                context = this,
                status = RunStatus.NEEDS_MANUAL_ACTION,
                reason = "Device screen locked during automation. Complete check-in manually.",
                notifyManualAction = true
            )
            return
        }

        val eventPackage = event.packageName?.toString().orEmpty()

        // Detect system biometric / credential prompt dialog overlay
        if (eventPackage == "com.android.systemui" && isBiometricDialogVisible(rootInActiveWindow)) {
            AutomationCoordinator.completeSession(
                context = this,
                status = RunStatus.NEEDS_MANUAL_ACTION,
                reason = "Biometric prompt appeared. Stopped safely for manual verification.",
                notifyManualAction = true
            )
            return
        }

        // Only inspect windows belonging to the configured target package
        if (eventPackage != session.targetPackage) return

        val rootNode = rootInActiveWindow ?: return

        // Safety check 2: OTP / 2FA / Biometric prompt inside target app
        val detectedSecurityKeyword = findSecurityPromptKeyword(rootNode)
        if (detectedSecurityKeyword != null) {
            AutomationCoordinator.completeSession(
                context = this,
                status = RunStatus.NEEDS_MANUAL_ACTION,
                reason = "Detected verification prompt ('$detectedSecurityKeyword'). Complete check-in manually.",
                notifyManualAction = true
            )
            return
        }

        // Step 1: Check if the attendance action button is already visible
        val attendanceNode = findMatchingActionNode(rootNode, session.attendanceLabels)
        if (attendanceNode != null) {
            val clickedLabel = attendanceNode.text?.toString()
                ?: attendanceNode.contentDescription?.toString()
                ?: "Attendance Button"
            if (clickNodeOrClickableParent(attendanceNode)) {
                AutomationCoordinator.completeSession(
                    context = this,
                    status = RunStatus.SUCCESS,
                    reason = "Tapped '$clickedLabel' in ${session.targetAppLabel}."
                )
            }
            return
        }

        // Step 2: If on a login screen and credentials were saved, fill & submit
        val loginNode = findMatchingActionNode(rootNode, session.loginLabels)
        if (loginNode != null && !session.loginClicked) {
            if (session.username.isBlank() || session.password.isBlank()) {
                AutomationCoordinator.completeSession(
                    context = this,
                    status = RunStatus.NEEDS_MANUAL_ACTION,
                    reason = "Login screen detected, but no credentials are saved in EncryptedSharedPreferences.",
                    notifyManualAction = true
                )
                return
            }

            if (!session.credentialsFilled) {
                val filled = fillLoginFields(rootNode, session.username, session.password)
                if (filled) {
                    session.credentialsFilled = true
                }
            }

            if (session.credentialsFilled && clickNodeOrClickableParent(loginNode)) {
                session.loginClicked = true
            }
        }
    }

    override fun onInterrupt() {
        // No persistent audio/feedback state to interrupt
    }

    private fun isBiometricDialogVisible(root: AccessibilityNodeInfo?): Boolean {
        if (root == null) return false
        return findSecurityPromptKeyword(root) != null
    }

    private fun findSecurityPromptKeyword(root: AccessibilityNodeInfo): String? {
        val queue = ArrayDeque<AccessibilityNodeInfo>()
        queue.add(root)
        while (queue.isNotEmpty()) {
            val node = queue.removeFirst()
            val combined = buildString {
                node.text?.let { append(it).append(' ') }
                node.contentDescription?.let { append(it).append(' ') }
                node.hintText?.let { append(it) }
            }.lowercase()

            if (combined.isNotBlank()) {
                val match = securityPromptKeywords.firstOrNull { keyword ->
                    combined.contains(keyword)
                }
                if (match != null) return match
            }

            for (i in 0 until node.childCount) {
                node.getChild(i)?.let { queue.add(it) }
            }
        }
        return null
    }

    private fun findMatchingActionNode(
        root: AccessibilityNodeInfo,
        targetLabels: List<String>
    ): AccessibilityNodeInfo? {
        val normalizedTargets = targetLabels.map { it.lowercase() }
        val queue = ArrayDeque<AccessibilityNodeInfo>()
        queue.add(root)

        while (queue.isNotEmpty()) {
            val node = queue.removeFirst()
            val text = node.text?.toString()?.trim()?.lowercase().orEmpty()
            val desc = node.contentDescription?.toString()?.trim()?.lowercase().orEmpty()

            val isMatch = normalizedTargets.any { label ->
                text == label || desc == label || text.contains(label) || desc.contains(label)
            }

            if (isMatch && node.isVisibleToUser && node.isEnabled) {
                return node
            }

            for (i in 0 until node.childCount) {
                node.getChild(i)?.let { queue.add(it) }
            }
        }
        return null
    }

    private fun fillLoginFields(
        root: AccessibilityNodeInfo,
        username: String,
        password: String
    ): Boolean {
        val editTexts = mutableListOf<AccessibilityNodeInfo>()
        val queue = ArrayDeque<AccessibilityNodeInfo>()
        queue.add(root)

        while (queue.isNotEmpty()) {
            val node = queue.removeFirst()
            if (node.isEditable || node.className?.toString()?.contains("EditText") == true) {
                editTexts.add(node)
            }
            for (i in 0 until node.childCount) {
                node.getChild(i)?.let { queue.add(it) }
            }
        }

        if (editTexts.isEmpty()) return false

        val passwordField = editTexts.firstOrNull { it.isPassword }
            ?: editTexts.firstOrNull { node ->
                val hint = (node.hintText?.toString() ?: node.contentDescription?.toString()).orEmpty().lowercase()
                hint.contains("pass")
            }

        val usernameField = editTexts.firstOrNull { node ->
            node != passwordField && !node.isPassword
        }

        var usernameOk = false
        var passwordOk = false

        if (usernameField != null) {
            usernameOk = setNodeText(usernameField, username)
        }
        if (passwordField != null) {
            passwordOk = setNodeText(passwordField, password)
        }

        return usernameOk && passwordOk
    }

    private fun setNodeText(node: AccessibilityNodeInfo, value: String): Boolean {
        val args = Bundle().apply {
            putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, value)
        }
        return node.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args)
    }

    private fun clickNodeOrClickableParent(node: AccessibilityNodeInfo): Boolean {
        var current: AccessibilityNodeInfo? = node
        var depth = 0
        while (current != null && depth < 6) {
            if (current.isClickable && current.isEnabled) {
                return current.performAction(AccessibilityNodeInfo.ACTION_CLICK)
            }
            current = current.parent
            depth++
        }
        return false
    }
}
