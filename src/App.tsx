import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlarmClock,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  Play,
  ShieldAlert,
  X,
  XCircle,
} from 'lucide-react';
import {
  ANDROID_PROJECT_FILES,
  SAMPLE_INSTALLED_APPS,
} from './data/androidProjectFiles';
import {
  ActiveOverlayState,
  AndroidPhonePreview,
  HeadsUpNotification,
} from './components/AndroidPhonePreview';
import { SourceExplorerView } from './components/SourceExplorerView';
import { AutomationFlowView } from './components/AutomationFlowView';
import { ManifestReferenceView } from './components/ManifestReferenceView';
import {
  ActivityLogEntry,
  AutomationTraceStep,
  PermissionState,
  RunStatus,
  ScheduleConfig,
  SimulationScenario,
  TriggerSource,
} from './types/attendance';
import {
  computeNextAlarmDate,
  formatNextAlarmSummary,
  formatTime12Hour,
} from './utils/scheduleMath';
import { buildAndroidProjectZip, triggerFileDownload } from './utils/zipExporter';

type WorkspaceTab = 'preview' | 'source' | 'flow' | 'manifest';

const STORAGE_CONFIG_KEY = 'attendance_assistant_config_v1';
const STORAGE_PERMS_KEY = 'attendance_assistant_perms_v1';
const STORAGE_LOGS_KEY = 'attendance_assistant_logs_v1';

const DEFAULT_CONFIG: ScheduleConfig = {
  masterEnabled: true,
  targetPackageName: 'com.zoho.people',
  targetAppLabel: 'Zoho People',
  hour: 9,
  minute: 0,
  activeDays: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
  username: 'alex.patel@company.com',
  password: '••••••••••••',
  loginButtonLabels: 'Sign In, Login, Log In, Continue',
  attendanceButtonLabels: 'Mark Attendance, Check In, Clock In, Punch In',
};

const DEFAULT_PERMISSIONS: PermissionState = {
  accessibilityGranted: true,
  exactAlarmGranted: true,
  batteryOptimizationExempt: false,
};

const INITIAL_LOGS: ActivityLogEntry[] = [
  {
    id: 'seed-1',
    timestampMillis: Date.now() - 1000 * 60 * 60 * 24,
    targetPackage: 'com.zoho.people',
    targetAppLabel: 'Zoho People',
    triggerSource: 'SCHEDULED_ALARM',
    status: 'SUCCESS',
    reason: "Tapped 'Check In' in Zoho People after filling saved credentials.",
  },
  {
    id: 'seed-2',
    timestampMillis: Date.now() - 1000 * 60 * 60 * 48,
    targetPackage: 'com.zoho.people',
    targetAppLabel: 'Zoho People',
    triggerSource: 'SCHEDULED_ALARM',
    status: 'NEEDS_MANUAL_ACTION',
    reason: 'Detected verification prompt (OTP / Biometric). Stopped safely and sent high-priority alert.',
  },
  {
    id: 'seed-3',
    timestampMillis: Date.now() - 1000 * 60 * 60 * 72,
    targetPackage: 'com.keka.hr',
    targetAppLabel: 'Keka HR',
    triggerSource: 'MANUAL_TEST',
    status: 'FAILED',
    reason: 'Timed out after 15s waiting for attendance button. Notification sent.',
  },
];

const SCENARIO_OPTIONS: {
  id: SimulationScenario;
  label: string;
  description: string;
}[] = [
  {
    id: 'STANDARD_LOGIN_AND_CHECKIN',
    label: 'Login + Check-In',
    description: 'Target app opens to login screen, fills EncryptedSharedPreferences credentials, taps Sign In, then taps Check In.',
  },
  {
    id: 'ALREADY_SIGNED_IN',
    label: 'Already Signed In',
    description: 'Target app opens directly to attendance dashboard and taps the configured Mark Attendance button.',
  },
  {
    id: 'SCREEN_LOCKED',
    label: 'Device Screen Locked',
    description: 'KeyguardManager reports locked screen. Automation halts immediately and sends a high-priority manual alert.',
  },
  {
    id: 'OTP_BIOMETRIC_PROMPT',
    label: 'OTP / Biometric Prompt',
    description: 'Target app presents 2FA / fingerprint verification. Service detects security prompt and stops safely.',
  },
  {
    id: 'TIMEOUT_15S',
    label: 'Button Missing (15s Timeout)',
    description: 'No matching label appears before the 15-second watchdog expires. Stops safely and dispatches high-priority notification.',
  },
];

function loadSaved<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('preview');
  const [selectedSourcePath, setSelectedSourcePath] = useState<string>(
    'app/src/main/java/com/attendanceassistant/app/automation/AttendanceAccessibilityService.kt'
  );

  const [config, setConfig] = useState<ScheduleConfig>(() =>
    loadSaved(STORAGE_CONFIG_KEY, DEFAULT_CONFIG)
  );
  const [permissions, setPermissions] = useState<PermissionState>(() =>
    loadSaved(STORAGE_PERMS_KEY, DEFAULT_PERMISSIONS)
  );
  const [logs, setLogs] = useState<ActivityLogEntry[]>(() =>
    loadSaved(STORAGE_LOGS_KEY, INITIAL_LOGS)
  );

  const [scenario, setScenario] = useState<SimulationScenario>('STANDARD_LOGIN_AND_CHECKIN');
  const [fastTimeout, setFastTimeout] = useState<boolean>(true);
  const [overlay, setOverlay] = useState<ActiveOverlayState | null>(null);
  const [notification, setNotification] = useState<HeadsUpNotification | null>(null);
  const [traceSteps, setTraceSteps] = useState<AutomationTraceStep[]>([]);
  const [showApkGuide, setShowApkGuide] = useState<boolean>(false);

  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PERMS_KEY, JSON.stringify(permissions));
    } catch {
      // Ignore storage quota errors
    }
  }, [permissions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LOGS_KEY, JSON.stringify(logs));
    } catch {
      // Ignore storage quota errors
    }
  }, [logs]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current.forEach((id) => window.clearInterval(id));
    };
  }, []);

  const clearScheduledTimers = () => {
    timersRef.current.forEach((id) => {
      window.clearTimeout(id);
      window.clearInterval(id);
    });
    timersRef.current = [];
  };

  const openSourceFile = (path: string) => {
    setSelectedSourcePath(path);
    setActiveTab('source');
  };

  const handleDownloadZip = () => {
    const zipBlob = buildAndroidProjectZip(ANDROID_PROJECT_FILES);
    triggerFileDownload(zipBlob, 'AttendanceAssistant-Android.zip');
    setShowApkGuide(true);
  };

  const appendLog = (
    triggerSource: TriggerSource,
    status: RunStatus,
    reason: string
  ) => {
    const entry: ActivityLogEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestampMillis: Date.now(),
      targetPackage: config.targetPackageName || '(none)',
      targetAppLabel: config.targetAppLabel || config.targetPackageName || 'Unknown App',
      triggerSource,
      status,
      reason,
    };
    setLogs((prev) => [entry, ...prev]);
  };

  const stopSimulation = () => {
    clearScheduledTimers();
    setOverlay(null);
  };

  const runSimulation = (triggerSource: TriggerSource) => {
    clearScheduledTimers();
    setNotification(null);

    if (!permissions.accessibilityGranted) {
      setNotification({
        id: Date.now(),
        title: 'Accessibility Service Required',
        body: 'Enable Attendance Assistant in Android Accessibility Settings before running automation.',
        priority: 'high',
        targetAppLabel: config.targetAppLabel || config.targetPackageName,
      });
      return;
    }

    const firstLoginLabel =
      config.loginButtonLabels
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)[0] || 'Sign In';
    const firstAttendanceLabel =
      config.attendanceButtonLabels
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)[0] || 'Mark Attendance';

    const appName = config.targetAppLabel || config.targetPackageName || 'Target App';

    const makeSteps = (overrides: Partial<AutomationTraceStep>[]): AutomationTraceStep[] => {
      const base: AutomationTraceStep[] = [
        {
          id: 'trigger',
          title: triggerSource === 'SCHEDULED_ALARM' ? 'Exact Alarm Triggered' : 'Manual Test Triggered',
          detail:
            triggerSource === 'SCHEDULED_ALARM'
              ? 'AttendanceAlarmReceiver acquired partial WakeLock & loaded config.'
              : 'MainViewModel invoked AutomationCoordinator.startRun(MANUAL_TEST).',
          kotlinRef:
            triggerSource === 'SCHEDULED_ALARM'
              ? 'AttendanceAlarmReceiver.onReceive()'
              : 'MainViewModel.triggerTestRunNow()',
          filePath:
            triggerSource === 'SCHEDULED_ALARM'
              ? 'app/src/main/java/com/attendanceassistant/app/automation/AttendanceAlarmReceiver.kt'
              : 'app/src/main/java/com/attendanceassistant/app/ui/MainViewModel.kt',
          state: 'done',
        },
        {
          id: 'keyguard',
          title: 'Keyguard Lock Screen Check',
          detail: 'Verifying KeyguardManager.isKeyguardLocked is false.',
          kotlinRef: 'AutomationCoordinator.startRun()',
          filePath:
            'app/src/main/java/com/attendanceassistant/app/automation/AutomationCoordinator.kt',
          state: 'pending',
        },
        {
          id: 'launch',
          title: 'Launch Target App & 15s Watchdog',
          detail: `Starting ${config.targetPackageName} and arming 15-second Coroutine timeout.`,
          kotlinRef: 'PackageManager.getLaunchIntentForPackage()',
          filePath:
            'app/src/main/java/com/attendanceassistant/app/automation/AutomationCoordinator.kt',
          state: 'pending',
        },
        {
          id: 'a11y',
          title: 'AccessibilityService Node Scan',
          detail: `Looking for '${firstLoginLabel}' or '${firstAttendanceLabel}'.`,
          kotlinRef: 'AttendanceAccessibilityService.onAccessibilityEvent()',
          filePath:
            'app/src/main/java/com/attendanceassistant/app/automation/AttendanceAccessibilityService.kt',
          state: 'pending',
        },
        {
          id: 'log',
          title: 'Safe Completion & Room Log',
          detail: 'Persisting timestamp, status, and reason into activity_logs table.',
          kotlinRef: 'ActivityLogDao.insert()',
          filePath: 'app/src/main/java/com/attendanceassistant/app/data/db/ActivityLogDao.kt',
          state: 'pending',
        },
      ];

      return base.map((step, i) => ({ ...step, ...(overrides[i] || {}) }));
    };

    const schedule = (ms: number, fn: () => void) => {
      const id = window.setTimeout(fn, ms);
      timersRef.current.push(id);
    };

    // Scenario 1: Screen Locked
    if (scenario === 'SCREEN_LOCKED') {
      setTraceSteps(
        makeSteps([
          { state: 'done' },
          {
            state: 'warning',
            detail: 'KeyguardManager.isKeyguardLocked == true. Halted before launching target app.',
          },
          { state: 'pending', detail: 'Skipped for device security.' },
          { state: 'pending', detail: 'Skipped for device security.' },
          {
            state: 'warning',
            detail: 'Logged Needs Manual Action & dispatched IMPORTANCE_HIGH notification.',
          },
        ])
      );

      setOverlay({
        running: false,
        scenario,
        phase: 'lock_screen',
        countdownSeconds: 15,
        statusMessage: 'Stopped safely: device screen is locked. High-priority notification sent.',
      });

      const reason = 'Stopped safely: device screen is locked. High-priority notification sent.';
      appendLog(triggerSource, 'NEEDS_MANUAL_ACTION', reason);
      setNotification({
        id: Date.now(),
        title: 'Complete Attendance Manually',
        body: `Device screen was locked at check-in time. Tap to open ${appName}.`,
        priority: 'high',
        targetAppLabel: appName,
      });
      return;
    }

    // Start launching target app for all unlocked scenarios
    setTraceSteps(
      makeSteps([
        { state: 'done' },
        { state: 'done', detail: 'Device is unlocked. Proceeding safely.' },
        { state: 'active' },
      ])
    );

    setOverlay({
      running: true,
      scenario,
      phase: 'launching',
      countdownSeconds: 15,
      statusMessage: `Launching ${appName} (${config.targetPackageName})...`,
    });

    // Scenario 2: Standard Login + Check-In
    if (scenario === 'STANDARD_LOGIN_AND_CHECKIN') {
      const hasCredentials = Boolean(config.username.trim() && config.password.trim());

      schedule(900, () => {
        if (!hasCredentials) {
          const reason =
            'Login screen detected, but no credentials are saved in EncryptedSharedPreferences.';
          setTraceSteps(
            makeSteps([
              { state: 'done' },
              { state: 'done' },
              { state: 'done' },
              { state: 'warning', detail: reason },
              { state: 'warning', detail: 'Logged Needs Manual Action & sent high-priority alert.' },
            ])
          );
          setOverlay({
            running: false,
            scenario,
            phase: 'otp_prompt',
            countdownSeconds: 14,
            statusMessage: reason,
          });
          appendLog(triggerSource, 'NEEDS_MANUAL_ACTION', reason);
          setNotification({
            id: Date.now(),
            title: 'Complete Attendance Manually',
            body: `${reason} Tap to open ${appName}.`,
            priority: 'high',
            targetAppLabel: appName,
          });
          return;
        }

        setTraceSteps(
          makeSteps([
            { state: 'done' },
            { state: 'done' },
            { state: 'done' },
            {
              state: 'active',
              detail: 'Filling username & password EditText nodes from EncryptedSharedPreferences.',
            },
          ])
        );
        setOverlay({
          running: true,
          scenario,
          phase: 'login_filling',
          countdownSeconds: 14,
          matchedLabel: firstLoginLabel,
          statusMessage: 'Injecting AES-256 encrypted credentials via ACTION_SET_TEXT...',
        });

        schedule(1100, () => {
          setOverlay({
            running: true,
            scenario,
            phase: 'login_clicking',
            countdownSeconds: 13,
            matchedLabel: firstLoginLabel,
            statusMessage: `Matched '${firstLoginLabel}' · Executing ACTION_CLICK...`,
          });
        });

        schedule(2000, () => {
          setTraceSteps(
            makeSteps([
              { state: 'done' },
              { state: 'done' },
              { state: 'done' },
              {
                state: 'active',
                detail: `Dashboard loaded. Scanning window tree for '${firstAttendanceLabel}'.`,
              },
            ])
          );
          setOverlay({
            running: true,
            scenario,
            phase: 'searching_attendance',
            countdownSeconds: 12,
            matchedLabel: firstAttendanceLabel,
            statusMessage: `Scanning ${appName} for '${firstAttendanceLabel}'...`,
          });
        });

        schedule(2900, () => {
          setOverlay({
            running: true,
            scenario,
            phase: 'tapping_attendance',
            countdownSeconds: 11,
            matchedLabel: firstAttendanceLabel,
            statusMessage: `Matched '${firstAttendanceLabel}' · Executing ACTION_CLICK...`,
          });
        });

        schedule(3700, () => {
          const reason = `Signed in and tapped '${firstAttendanceLabel}' in ${appName}.`;
          setTraceSteps(
            makeSteps([
              { state: 'done' },
              { state: 'done' },
              { state: 'done' },
              { state: 'done', detail: reason },
              { state: 'done', detail: 'Recorded Success in local Room activity_logs table.' },
            ])
          );
          setOverlay({
            running: false,
            scenario,
            phase: 'completed',
            countdownSeconds: 11,
            matchedLabel: firstAttendanceLabel,
            statusMessage: reason,
          });
          appendLog(triggerSource, 'SUCCESS', reason);
          setNotification({
            id: Date.now(),
            title: 'Attendance Marked',
            body: `Successfully completed check-in for ${appName}.`,
            priority: 'default',
            targetAppLabel: appName,
          });
        });
      });
      return;
    }

    // Scenario 3: Already Signed In
    if (scenario === 'ALREADY_SIGNED_IN') {
      schedule(850, () => {
        setTraceSteps(
          makeSteps([
            { state: 'done' },
            { state: 'done' },
            { state: 'done' },
            {
              state: 'active',
              detail: `App already authenticated. Scanning for '${firstAttendanceLabel}'.`,
            },
          ])
        );
        setOverlay({
          running: true,
          scenario,
          phase: 'searching_attendance',
          countdownSeconds: 14,
          matchedLabel: firstAttendanceLabel,
          statusMessage: `Scanning ${appName} dashboard for '${firstAttendanceLabel}'...`,
        });
      });

      schedule(1700, () => {
        setOverlay({
          running: true,
          scenario,
          phase: 'tapping_attendance',
          countdownSeconds: 13,
          matchedLabel: firstAttendanceLabel,
          statusMessage: `Matched '${firstAttendanceLabel}' · Executing ACTION_CLICK...`,
        });
      });

      schedule(2500, () => {
        const reason = `Tapped '${firstAttendanceLabel}' in ${appName}.`;
        setTraceSteps(
          makeSteps([
            { state: 'done' },
            { state: 'done' },
            { state: 'done' },
            { state: 'done', detail: reason },
            { state: 'done', detail: 'Recorded Success in Room database.' },
          ])
        );
        setOverlay({
          running: false,
          scenario,
          phase: 'completed',
          countdownSeconds: 12,
          matchedLabel: firstAttendanceLabel,
          statusMessage: reason,
        });
        appendLog(triggerSource, 'SUCCESS', reason);
        setNotification({
          id: Date.now(),
          title: 'Attendance Marked',
          body: `Successfully completed check-in for ${appName}.`,
          priority: 'default',
          targetAppLabel: appName,
        });
      });
      return;
    }

    // Scenario 4: OTP / Biometric Prompt
    if (scenario === 'OTP_BIOMETRIC_PROMPT') {
      schedule(950, () => {
        const reason =
          "Detected verification prompt ('otp / biometric'). Stopped safely for manual completion.";
        setTraceSteps(
          makeSteps([
            { state: 'done' },
            { state: 'done' },
            { state: 'done' },
            { state: 'warning', detail: reason },
            {
              state: 'warning',
              detail: 'Logged Needs Manual Action & dispatched IMPORTANCE_HIGH alert.',
            },
          ])
        );
        setOverlay({
          running: false,
          scenario,
          phase: 'otp_prompt',
          countdownSeconds: 14,
          statusMessage: reason,
        });
        appendLog(triggerSource, 'NEEDS_MANUAL_ACTION', reason);
        setNotification({
          id: Date.now(),
          title: 'Complete Attendance Manually',
          body: `OTP or biometric prompt appeared in ${appName}. Tap to verify manually.`,
          priority: 'high',
          targetAppLabel: appName,
        });
      });
      return;
    }

    // Scenario 5: 15-Second Watchdog Timeout
    if (scenario === 'TIMEOUT_15S') {
      const stepMs = fastTimeout ? 220 : 1000;
      let remaining = 15;

      schedule(600, () => {
        setTraceSteps(
          makeSteps([
            { state: 'done' },
            { state: 'done' },
            { state: 'done' },
            {
              state: 'active',
              detail: `No match yet for '${firstAttendanceLabel}'. Watchdog counting down 15s...`,
            },
          ])
        );

        const intervalId = window.setInterval(() => {
          remaining -= 1;
          if (remaining > 0) {
            setOverlay({
              running: true,
              scenario,
              phase: 'searching_attendance',
              countdownSeconds: remaining,
              matchedLabel: firstAttendanceLabel,
              statusMessage: `Searching for '${firstAttendanceLabel}' — ${remaining}s remaining before safe stop...`,
            });
          } else {
            window.clearInterval(intervalId);
            const reason =
              'Timed out after 15s waiting for attendance button. High-priority notification sent.';
            setTraceSteps(
              makeSteps([
                { state: 'done' },
                { state: 'done' },
                { state: 'done' },
                { state: 'error', detail: '15-second Coroutine timeout elapsed without matching node.' },
                {
                  state: 'warning',
                  detail: 'Logged Needs Manual Action & sent IMPORTANCE_HIGH alert.',
                },
              ])
            );
            setOverlay({
              running: false,
              scenario,
              phase: 'timeout_reached',
              countdownSeconds: 0,
              statusMessage: reason,
            });
            appendLog(triggerSource, 'NEEDS_MANUAL_ACTION', reason);
            setNotification({
              id: Date.now(),
              title: 'Complete Attendance Manually',
              body: `Expected button not found within 15s in ${appName}. Tap to complete check-in.`,
              priority: 'high',
              targetAppLabel: appName,
            });
          }
        }, stepMs);

        timersRef.current.push(intervalId);
      });
    }
  };

  const nextAlarmText = useMemo(
    () => formatNextAlarmSummary(computeNextAlarmDate(config)),
    [config]
  );

  const grantedCount = [
    permissions.accessibilityGranted,
    permissions.exactAlarmGranted,
    permissions.batteryOptimizationExempt,
  ].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#111827]">
      {/* Exact 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-[#E2E7EE] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-8 px-6">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className="font-display text-[17px] font-bold tracking-tight text-[#111827] whitespace-nowrap shrink-0"
          >
            Attendance Assistant
          </button>

          {/* Zone 2: 4 clean single-line text navigation links */}
          <nav className="hidden md:flex items-center gap-7 text-[13.5px] font-medium text-[#475569]">
            {(
              [
                { id: 'preview', label: 'Interactive Preview' },
                { id: 'source', label: 'Kotlin Source' },
                { id: 'flow', label: 'Automation Flow' },
                { id: 'manifest', label: 'Android Manifest' },
              ] as const
            ).map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'font-semibold text-[#111827]'
                      : 'text-[#475569] hover:text-[#111827]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute bottom-[-19px] left-0 right-0 h-[2px] bg-[#1B6B50]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary CTA button */}
          <button
            type="button"
            onClick={handleDownloadZip}
            className="flex h-9 items-center gap-2 rounded-lg bg-[#1B6B50] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#155640] whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download Android ZIP</span>
          </button>
        </div>

        {/* Mobile Secondary Tab Bar */}
        <div className="flex items-center gap-4 overflow-x-auto border-t border-[#EEF2F6] px-6 py-2.5 text-[13px] font-medium md:hidden">
          {(
            [
              { id: 'preview', label: 'Preview' },
              { id: 'source', label: 'Kotlin Source' },
              { id: 'flow', label: 'Flow' },
              { id: 'manifest', label: 'Manifest' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`whitespace-nowrap shrink-0 ${
                activeTab === item.id
                  ? 'font-semibold text-[#1B6B50]'
                  : 'text-[#475569]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-[1380px] px-6 py-8">
        {activeTab === 'preview' && (
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[412px_1fr]">
            {/* Left Focal Anchor: Interactive Material 3 Android App */}
            <div className="lg:sticky lg:top-24">
              <AndroidPhonePreview
                config={config}
                permissions={permissions}
                installedApps={SAMPLE_INSTALLED_APPS}
                logs={logs}
                overlay={overlay}
                notification={notification}
                onDismissNotification={() => setNotification(null)}
                onConfigChange={setConfig}
                onPermissionsChange={setPermissions}
                onClearCredentials={() =>
                  setConfig((prev) => ({ ...prev, username: '', password: '' }))
                }
                onClearLogs={() => setLogs([])}
                onTestRunNow={() => runSimulation('MANUAL_TEST')}
                onStopSimulation={stopSimulation}
              />
            </div>

            {/* Right Workspace Column: Simulation Harness & Live Kotlin Trace */}
            <div className="min-w-0 space-y-8">
              {/* Intro Header */}
              <div>
                <p className="text-[12.5px] font-medium text-[#475569]">
                  Kotlin 2.0 · Jetpack Compose Material 3 · AlarmManager · AccessibilityService · Room
                </p>
                <h1 className="mt-1.5 text-[30px] font-bold tracking-tight text-[#111827] [text-wrap:balance]">
                  Native Android Attendance Automation
                </h1>
                <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#475569]">
                  Configure the Material 3 Android preview on the left, grant permissions via its simulated Android Settings screens, and test every fail-safe guardrail. All {ANDROID_PROJECT_FILES.length} real Gradle, Kotlin, adaptive icon, and GitHub Actions APK build files are packaged in the ZIP export.
                </p>
              </div>

              {/* Build Installable APK Panel */}
              <section className="rounded-2xl border border-[#E2E7EE] bg-white p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="max-w-xl">
                    <h2 className="text-[16px] font-semibold text-[#111827]">
                      Build Installable APK
                    </h2>
                    <p className="mt-1 text-[13px] leading-relaxed text-[#475569]">
                      This web environment cannot run the Android SDK binary compiler directly, so the project ZIP includes a pre-configured{' '}
                      <code className="font-mono text-[12px] text-[#111827]">.github/workflows/build-apk.yml</code>{' '}
                      cloud builder (no Android Studio needed) as well as full Gradle files for local Android Studio builds.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openSourceFile('.github/workflows/build-apk.yml')}
                      className="flex h-9 items-center rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-[12.5px] font-medium text-[#111827] hover:bg-[#F8FAFC] whitespace-nowrap"
                    >
                      Inspect Workflow
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadZip}
                      className="flex h-9 items-center gap-1.5 rounded-lg bg-[#1B6B50] px-3.5 text-[12.5px] font-semibold text-white hover:bg-[#155640] whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download ZIP</span>
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 border-t border-[#EEF2F6] pt-4 sm:grid-cols-2">
                  <div>
                    <p className="text-[12.5px] font-semibold text-[#111827]">
                      01. Cloud Build via GitHub Actions (No PC Setup)
                    </p>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-[#475569]">
                      Unzip and upload the folder to a free GitHub repo. Open the Actions tab to download the signed{' '}
                      <code className="font-mono text-[11.5px] text-[#111827]">app-debug.apk</code> artifact in ~2 minutes.
                    </p>
                  </div>
                  <div>
                    <p className="text-[12.5px] font-semibold text-[#111827]">
                      02. Local Build in Android Studio
                    </p>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-[#475569]">
                      Open the unzipped folder in Android Studio, wait for Gradle Sync, and click{' '}
                      <strong className="font-medium text-[#111827]">Build → Build APK(s)</strong> to generate{' '}
                      <code className="font-mono text-[11.5px] text-[#111827]">app-debug.apk</code>.
                    </p>
                  </div>
                </div>
              </section>

              {/* Scenario Test Runner */}
              <section className="rounded-2xl border border-[#E2E7EE] bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-[16px] font-semibold text-[#111827]">
                      Automation Scenario Simulator
                    </h2>
                    <p className="mt-0.5 text-[13px] text-[#475569]">
                      Choose a runtime condition to test AlarmManager and AccessibilityService behavior live on the device preview.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => runSimulation('SCHEDULED_ALARM')}
                      className="flex h-10 items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 text-[13px] font-semibold text-[#111827] hover:bg-[#F8FAFC] whitespace-nowrap"
                    >
                      <AlarmClock className="h-4 w-4 text-[#1B6B50]" />
                      <span>Simulate Exact Alarm</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => runSimulation('MANUAL_TEST')}
                      className="flex h-10 items-center gap-2 rounded-lg bg-[#1B6B50] px-4 text-[13px] font-semibold text-white hover:bg-[#155640] whitespace-nowrap"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>Test Run Now</span>
                    </button>
                  </div>
                </div>

                {/* Scenario Selector Grid */}
                <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                  {SCENARIO_OPTIONS.map((opt) => {
                    const selected = scenario === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setScenario(opt.id)}
                        className={`rounded-xl border p-3.5 text-left transition-colors ${
                          selected
                            ? 'border-[#1B6B50] bg-[#ECF6F1]'
                            : 'border-[#E2E7EE] bg-[#FAFBFD] hover:border-[#CBD5E1] hover:bg-white'
                        }`}
                      >
                        <p
                          className={`text-[13px] font-semibold ${
                            selected ? 'text-[#114835]' : 'text-[#111827]'
                          }`}
                        >
                          {opt.label}
                        </p>
                        <p className="mt-1 text-[12px] leading-snug text-[#475569]">
                          {opt.description}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {scenario === 'TIMEOUT_15S' && (
                  <div className="mt-4 flex items-center justify-between border-t border-[#EEF2F6] pt-4 text-[13px]">
                    <span className="text-[#475569]">
                      15-second watchdog countdown speed
                    </span>
                    <div className="inline-flex rounded-lg bg-[#F1F5F9] p-1">
                      <button
                        type="button"
                        onClick={() => setFastTimeout(true)}
                        className={`rounded-md px-3 py-1 text-[12px] font-medium ${
                          fastTimeout
                            ? 'bg-white text-[#111827] shadow-xs'
                            : 'text-[#475569]'
                        }`}
                      >
                        Accelerated (3s)
                      </button>
                      <button
                        type="button"
                        onClick={() => setFastTimeout(false)}
                        className={`rounded-md px-3 py-1 text-[12px] font-medium ${
                          !fastTimeout
                            ? 'bg-white text-[#111827] shadow-xs'
                            : 'text-[#475569]'
                        }`}
                      >
                        Real-time (15s)
                      </button>
                    </div>
                  </div>
                )}
              </section>

              {/* Live Kotlin Execution Trace */}
              <section className="rounded-2xl border border-[#E2E7EE] bg-white p-6">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-[16px] font-semibold text-[#111827]">
                      Kotlin Execution Trace
                    </h2>
                    <p className="mt-0.5 text-[13px] text-[#475569]">
                      Inspect the exact Kotlin classes and safety checks invoked during each run.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('source')}
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1B6B50] hover:underline whitespace-nowrap"
                  >
                    <span>Browse all {ANDROID_PROJECT_FILES.length} files</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {traceSteps.length === 0 ? (
                  <div className="mt-5 border-t border-[#EEF2F6] pt-5 text-[13.5px] text-[#64748B]">
                    Run <strong className="font-semibold text-[#111827]">Test Run Now</strong> or{' '}
                    <strong className="font-semibold text-[#111827]">Simulate Exact Alarm</strong>{' '}
                    above to trace how <code className="font-mono text-[12px] text-[#111827]">AttendanceAlarmReceiver</code>,{' '}
                    <code className="font-mono text-[12px] text-[#111827]">AutomationCoordinator</code>, and{' '}
                    <code className="font-mono text-[12px] text-[#111827]">AttendanceAccessibilityService</code>{' '}
                    handle your current configuration.
                  </div>
                ) : (
                  <div className="mt-5 divide-y divide-[#EEF2F6] border-t border-[#EEF2F6]">
                    {traceSteps.map((step) => (
                      <div
                        key={step.id}
                        className="flex flex-wrap items-start justify-between gap-3 py-3.5"
                      >
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5 shrink-0">
                            {step.state === 'done' && (
                              <CheckCircle2 className="h-4 w-4 text-[#15803D]" />
                            )}
                            {step.state === 'warning' && (
                              <AlertTriangle className="h-4 w-4 text-[#B45309]" />
                            )}
                            {step.state === 'error' && (
                              <XCircle className="h-4 w-4 text-[#B91C1C]" />
                            )}
                            {step.state === 'active' && (
                              <ShieldAlert className="h-4 w-4 text-[#1B6B50]" />
                            )}
                            {step.state === 'pending' && (
                              <div className="mt-1 h-2.5 w-2.5 rounded-full border border-[#CBD5E1]" />
                            )}
                          </div>
                          <div>
                            <p className="text-[13.5px] font-semibold text-[#111827]">
                              {step.title}
                            </p>
                            <p className="mt-0.5 text-[12.5px] text-[#475569]">{step.detail}</p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => openSourceFile(step.filePath)}
                          className="font-mono text-[11.5px] font-medium text-[#1B6B50] hover:underline whitespace-nowrap"
                        >
                          {step.kotlinRef}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Clean Unboxed Configuration Summary */}
              <section className="rounded-2xl border border-[#E2E7EE] bg-white p-6">
                <h2 className="text-[16px] font-semibold text-[#111827]">
                  Current Device Configuration Summary
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-x-8 gap-y-4 border-t border-[#EEF2F6] pt-4 sm:grid-cols-2">
                  <div>
                    <p className="text-[12px] text-[#64748B]">Target Package</p>
                    <p className="mt-0.5 font-mono text-[13px] font-medium text-[#111827]">
                      {config.targetPackageName || 'Not configured'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px] text-[#64748B]">Scheduled Trigger</p>
                    <p className="mt-0.5 text-[13px] font-medium text-[#111827] tabular-nums">
                      {formatTime12Hour(config.hour, config.minute)} · {nextAlarmText}
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px] text-[#64748B]">Encrypted Credentials</p>
                    <p className="mt-0.5 text-[13px] font-medium text-[#111827]">
                      {config.username && config.password
                        ? `Stored for ${config.username} (AES-256-GCM)`
                        : 'Optional — none saved (direct check-in mode)'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px] text-[#64748B]">System Permissions</p>
                    <p className="mt-0.5 text-[13px] font-medium text-[#111827] tabular-nums">
                      {grantedCount} of 3 granted ·{' '}
                      <span className={grantedCount === 3 ? 'text-[#15803D]' : 'text-[#B45309]'}>
                        {grantedCount === 3 ? 'Ready for Doze mode' : 'Review missing permission'}
                      </span>
                    </p>
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}

        {activeTab === 'source' && (
          <SourceExplorerView
            files={ANDROID_PROJECT_FILES}
            selectedFilePath={selectedSourcePath}
            onSelectFile={setSelectedSourcePath}
          />
        )}

        {activeTab === 'flow' && (
          <AutomationFlowView onOpenSourceFile={openSourceFile} />
        )}

        {activeTab === 'manifest' && (
          <ManifestReferenceView
            files={ANDROID_PROJECT_FILES}
            onOpenSourceFile={openSourceFile}
          />
        )}
      </main>

      {/* Post-Download APK Build Guide Modal */}
      {showApkGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#E2E7EE] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-[18px] font-bold text-[#111827]">
                  Android Project ZIP Downloaded
                </h2>
                <p className="mt-1 text-[13px] text-[#475569]">
                  Follow either path below to compile your installable{' '}
                  <code className="font-mono text-[12px] text-[#111827]">app-debug.apk</code>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowApkGuide(false)}
                aria-label="Close APK build guide"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#111827]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4 border-t border-[#EEF2F6] pt-4 text-[13px] leading-relaxed text-[#334155]">
              <div>
                <p className="font-semibold text-[#111827]">
                  Option A — Build APK in the Cloud (No Android Studio)
                </p>
                <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-[#475569]">
                  <li>Unzip <code className="font-mono text-[12px] text-[#111827]">AttendanceAssistant-Android.zip</code>.</li>
                  <li>Push the folder contents to a new GitHub repository.</li>
                  <li>Open the repository&apos;s <strong className="font-medium text-[#111827]">Actions</strong> tab and download <code className="font-mono text-[12px] text-[#111827]">AttendanceAssistant-debug-apk</code>.</li>
                </ol>
              </div>

              <div className="border-t border-[#EEF2F6] pt-4">
                <p className="font-semibold text-[#111827]">
                  Option B — Build APK Locally in Android Studio
                </p>
                <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-[#475569]">
                  <li>Open the unzipped <code className="font-mono text-[12px] text-[#111827]">AttendanceAssistant</code> folder in Android Studio.</li>
                  <li>Click <strong className="font-medium text-[#111827]">Build → Build Bundle(s) / APK(s) → Build APK(s)</strong>.</li>
                  <li>Install <code className="font-mono text-[12px] text-[#111827]">app/build/outputs/apk/debug/app-debug.apk</code> on your phone.</li>
                </ol>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setShowApkGuide(false)}
                className="rounded-lg bg-[#1B6B50] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#155640]"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
