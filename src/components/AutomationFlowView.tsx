import React from 'react';
import { ArrowRight } from 'lucide-react';

interface AutomationFlowViewProps {
  onOpenSourceFile: (path: string) => void;
}

const PIPELINE_STEPS = [
  {
    index: '01',
    title: 'Exact Alarm Scheduling & Boot Recovery',
    component: 'AttendanceAlarmScheduler.kt · BootCompletedReceiver.kt',
    filePath: 'app/src/main/java/com/attendanceassistant/app/automation/AttendanceAlarmScheduler.kt',
    description:
      'Computes the next matching Mon–Sun timestamp using java.time.ZonedDateTime and registers an RTC_WAKEUP alarm via AlarmManager.setExactAndAllowWhileIdle(). BootCompletedReceiver automatically restores alarms after device reboot, timezone edits, or exact-alarm permission changes.',
    details: [
      'Checks AlarmManager.canScheduleExactAlarms() on Android 12+ (API 31+)',
      'Acquires a bounded 10-second PARTIAL_WAKE_LOCK in AttendanceAlarmReceiver',
      'Immediately schedules the following active weekday once triggered',
    ],
  },
  {
    index: '02',
    title: 'Android Keystore Credential Vault',
    component: 'SecurePreferencesStore.kt',
    filePath: 'app/src/main/java/com/attendanceassistant/app/data/prefs/SecurePreferencesStore.kt',
    description:
      'Optional username and password fields are encrypted at rest with EncryptedSharedPreferences backed by an Android Keystore AES-256-GCM MasterKey. Cloud backup and device-transfer extraction are explicitly blocked via data_extraction_rules.xml.',
    details: [
      'AES256_SIV key encryption + AES256_GCM value encryption',
      'allowBackup="false" and explicit sharedpref exclusion rules',
      'One-tap credential wipe removes both keys from encrypted storage',
    ],
  },
  {
    index: '03',
    title: 'Scoped AccessibilityService Node Matching',
    component: 'AttendanceAccessibilityService.kt',
    filePath: 'app/src/main/java/com/attendanceassistant/app/automation/AttendanceAccessibilityService.kt',
    description:
      'Stays completely idle until AutomationCoordinator opens an active run session. While active, traverses only the configured target package window tree to match configurable labels, inject credentials into EditText nodes via ACTION_SET_TEXT, and tap buttons via clickable-parent resolution.',
    details: [
      'Ignores all events outside an active session or from unrelated packages',
      'Matches both AccessibilityNodeInfo.text and contentDescription case-insensitively',
      'Walks up to 6 ancestor nodes to locate clickable Compose/View containers',
    ],
  },
  {
    index: '04',
    title: 'Fail-Safe Guardrails & High-Priority Alerts',
    component: 'AutomationCoordinator.kt · NotificationHelper.kt',
    filePath: 'app/src/main/java/com/attendanceassistant/app/automation/AutomationCoordinator.kt',
    description:
      'Before launching the target app and on every window event, the engine verifies the device is unlocked and free of security prompts. If anything unexpected happens, automation halts immediately and dispatches an IMPORTANCE_HIGH notification with a direct tap-to-open intent.',
    details: [
      'Lock Screen Check: KeyguardManager.isKeyguardLocked stops safely before launch or mid-run',
      'OTP & Biometric Detection: Detects 2FA/OTP wording and SystemUI biometric overlays',
      '15-Second Watchdog: Coroutine timer cancels the session if no expected button matches',
    ],
  },
  {
    index: '05',
    title: 'Local Room Persistence & Reactive Audit Log',
    component: 'ActivityLogEntity.kt · ActivityLogDao.kt · AppDatabase.kt',
    filePath: 'app/src/main/java/com/attendanceassistant/app/data/db/ActivityLogEntity.kt',
    description:
      'Every scheduled alarm or manual test writes an immutable row to the local SQLite Room database containing epoch timestamp, target package, trigger source, status (Success, Failed, Needs Manual Action), and a concise diagnostic reason.',
    details: [
      'Reactive Flow<List<ActivityLogEntity>> updates Compose ActivityLogScreen immediately',
      'Filterable by All, Success, Manual, or Failed status in Material 3',
      'Zero external network calls — all logs remain strictly on-device',
    ],
  },
];

export const AutomationFlowView: React.FC<AutomationFlowViewProps> = ({ onOpenSourceFile }) => {
  return (
    <div className="space-y-8">
      <div className="max-w-3xl">
        <h1 className="text-[28px] font-bold tracking-tight text-[#111827] [text-wrap:balance]">
          Scheduling, Accessibility & Fail-Safe Lifecycle
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-[#475569]">
          Attendance Assistant separates alarm triggering, session coordination, accessibility tree traversal, and Room persistence so automated check-ins execute deterministically and stop safely whenever human verification is required.
        </p>
      </div>

      {/* Pipeline Steps */}
      <div className="divide-y divide-[#E2E7EE] rounded-2xl border border-[#E2E7EE] bg-white">
        {PIPELINE_STEPS.map((step) => (
          <div
            key={step.index}
            className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-[260px_1fr]"
          >
            <div>
              <p className="font-mono text-[12px] font-semibold text-[#1B6B50] tabular-nums">
                {step.index}. Stage
              </p>
              <h2 className="mt-1 text-[17px] font-semibold text-[#111827]">{step.title}</h2>
              <p className="mt-1.5 font-mono text-[11.5px] text-[#64748B]">{step.component}</p>
              <button
                type="button"
                onClick={() => onOpenSourceFile(step.filePath)}
                className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#1B6B50] hover:underline"
              >
                <span>Open Kotlin Source</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div>
              <p className="text-[14.5px] leading-relaxed text-[#334155]">{step.description}</p>
              <ul className="mt-4 space-y-2 border-t border-[#F1F5F9] pt-4 text-[13.5px] text-[#475569]">
                {step.details.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1B6B50]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
