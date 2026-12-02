package com.attendanceassistant.app.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.ErrorOutline
import androidx.compose.material.icons.outlined.WarningAmber
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.attendanceassistant.app.data.db.ActivityLogEntity
import com.attendanceassistant.app.data.db.RunStatus
import com.attendanceassistant.app.data.db.TriggerSource
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter

@Composable
fun ActivityLogScreen(
    logs: List<ActivityLogEntity>,
    onClearLogs: () -> Unit,
    modifier: Modifier = Modifier
) {
    var selectedFilter by remember { mutableStateOf<RunStatus?>(null) }
    var showClearDialog by remember { mutableStateOf(false) }

    val filteredLogs = remember(logs, selectedFilter) {
        if (selectedFilter == null) logs
        else logs.filter { it.status == selectedFilter }
    }

    val formatter = remember {
        DateTimeFormatter.ofPattern("MMM d, yyyy · hh:mm:ss a")
            .withZone(ZoneId.systemDefault())
    }

    Column(
        modifier = modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp, vertical = 12.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                FilterChip(
                    selected = selectedFilter == null,
                    onClick = { selectedFilter = null },
                    label = { Text("All") }
                )
                FilterChip(
                    selected = selectedFilter == RunStatus.SUCCESS,
                    onClick = { selectedFilter = RunStatus.SUCCESS },
                    label = { Text("Success") }
                )
                FilterChip(
                    selected = selectedFilter == RunStatus.NEEDS_MANUAL_ACTION,
                    onClick = { selectedFilter = RunStatus.NEEDS_MANUAL_ACTION },
                    label = { Text("Manual") }
                )
                FilterChip(
                    selected = selectedFilter == RunStatus.FAILED,
                    onClick = { selectedFilter = RunStatus.FAILED },
                    label = { Text("Failed") }
                )
            }

            if (logs.isNotEmpty()) {
                TextButton(onClick = { showClearDialog = true }) {
                    Icon(Icons.Outlined.DeleteOutline, contentDescription = "Clear logs")
                }
            }
        }

        Spacer(modifier = Modifier.height(10.dp))

        if (filteredLogs.isEmpty()) {
            Box(
                modifier = Modifier.fillMaxSize(),
                contentAlignment = Alignment.Center
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(
                        text = "No activity recorded yet",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Medium
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "Scheduled alarms and manual test runs will appear here.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        } else {
            LazyColumn(
                verticalArrangement = Arrangement.spacedBy(10.dp),
                contentPadding = PaddingValues(bottom = 16.dp)
            ) {
                items(filteredLogs, key = { it.id }) { entry ->
                    ActivityLogCard(
                        entry = entry,
                        formattedTime = formatter.format(Instant.ofEpochMilli(entry.timestampMillis))
                    )
                }
            }
        }
    }

    if (showClearDialog) {
        AlertDialog(
            onDismissRequest = { showClearDialog = false },
            title = { Text("Clear Activity Log?") },
            text = { Text("This deletes all saved automation run records from local Room storage.") },
            confirmButton = {
                TextButton(
                    onClick = {
                        onClearLogs()
                        showClearDialog = false
                    }
                ) {
                    Text("Clear All")
                }
            },
            dismissButton = {
                TextButton(onClick = { showClearDialog = false }) {
                    Text("Cancel")
                }
            }
        )
    }
}

@Composable
private fun ActivityLogCard(
    entry: ActivityLogEntity,
    formattedTime: String
) {
    val (statusLabel, statusColor, icon) = when (entry.status) {
        RunStatus.SUCCESS -> Triple(
            "Success",
            Color(0xFF15803D),
            Icons.Outlined.CheckCircle
        )
        RunStatus.NEEDS_MANUAL_ACTION -> Triple(
            "Needs Manual Action",
            Color(0xFFB45309),
            Icons.Outlined.WarningAmber
        )
        RunStatus.FAILED -> Triple(
            "Failed",
            MaterialTheme.colorScheme.error,
            Icons.Outlined.ErrorOutline
        )
    }

    val sourceLabel = when (entry.triggerSource) {
        TriggerSource.SCHEDULED_ALARM -> "Scheduled Alarm"
        TriggerSource.MANUAL_TEST -> "Manual Test"
    }

    Card(
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Icon(
                        imageVector = icon,
                        contentDescription = statusLabel,
                        tint = statusColor
                    )
                    Text(
                        text = statusLabel,
                        style = MaterialTheme.typography.labelLarge,
                        color = statusColor,
                        fontWeight = FontWeight.SemiBold
                    )
                }
                Text(
                    text = sourceLabel,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }

            Text(
                text = entry.reason,
                style = MaterialTheme.typography.bodyMedium
            )

            Text(
                text = "$formattedTime · ${entry.targetPackage}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
    }
}
