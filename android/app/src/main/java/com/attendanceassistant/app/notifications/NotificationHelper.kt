package com.attendanceassistant.app.notifications

import android.Manifest
import android.annotation.SuppressLint
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.attendanceassistant.app.MainActivity

object NotificationHelper {

    private const val CHANNEL_MANUAL_ACTION = "attendance_manual_action"
    private const val CHANNEL_STATUS = "attendance_run_status"
    private const val NOTIFICATION_ID_MANUAL = 4001
    private const val NOTIFICATION_ID_SUCCESS = 4002

    fun createChannels(context: Context) {
        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

        val manualChannel = NotificationChannel(
            CHANNEL_MANUAL_ACTION,
            "Manual Attendance Action Required",
            NotificationManager.IMPORTANCE_HIGH
        ).apply {
            description = "High-priority alerts when automated check-in pauses for lock screen, OTP, biometrics, or timeout."
            enableVibration(true)
            setShowBadge(true)
        }

        val statusChannel = NotificationChannel(
            CHANNEL_STATUS,
            "Attendance Run Confirmations",
            NotificationManager.IMPORTANCE_DEFAULT
        ).apply {
            description = "Confirmations when scheduled attendance check-in completes."
        }

        manager.createNotificationChannel(manualChannel)
        manager.createNotificationChannel(statusChannel)
    }

    @SuppressLint("MissingPermission")
    fun showManualActionNotification(
        context: Context,
        targetPackage: String,
        reason: String
    ) {
        if (!hasNotificationPermission(context)) return

        val launchIntent = context.packageManager.getLaunchIntentForPackage(targetPackage)
            ?: context.packageManager.getLaunchIntentForPackage(context.packageName)

        val contentIntent = launchIntent?.let {
            PendingIntent.getActivity(
                context,
                NOTIFICATION_ID_MANUAL,
                it,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
        }

        val notification = NotificationCompat.Builder(context, CHANNEL_MANUAL_ACTION)
            .setSmallIcon(android.R.drawable.ic_dialog_alert)
            .setContentTitle("Complete Attendance Manually")
            .setContentText(reason)
            .setStyle(NotificationCompat.BigTextStyle().bigText("$reason Tap to open the attendance app now."))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setAutoCancel(true)
            .setContentIntent(contentIntent)
            .build()

        NotificationManagerCompat.from(context).notify(NOTIFICATION_ID_MANUAL, notification)
    }

    @SuppressLint("MissingPermission")
    fun showSuccessNotification(context: Context, targetAppName: String) {
        if (!hasNotificationPermission(context)) return

        val openAppIntent = android.content.Intent(context, MainActivity::class.java)
        val pendingIntent = PendingIntent.getActivity(
            context,
            NOTIFICATION_ID_SUCCESS,
            openAppIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notification = NotificationCompat.Builder(context, CHANNEL_STATUS)
            .setSmallIcon(android.R.drawable.ic_menu_my_calendar)
            .setContentTitle("Attendance Marked")
            .setContentText("Successfully completed check-in for $targetAppName.")
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setAutoCancel(true)
            .setContentIntent(pendingIntent)
            .build()

        NotificationManagerCompat.from(context).notify(NOTIFICATION_ID_SUCCESS, notification)
    }

    private fun hasNotificationPermission(context: Context): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
        } else {
            true
        }
    }
}
