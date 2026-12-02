import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BellRing,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Fingerprint,
  History,
  KeyRound,
  Lock,
  Play,
  Search,
  ShieldCheck,
  Smartphone,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {
  ActivityLogEntry,
  DayKey,
  InstalledApp,
  PermissionState,
  RunStatus,
  ScheduleConfig,
  SimulationScenario,
} from '../types/attendance';
import {
  ALL_DAYS,
  computeNextAlarmDate,
  formatLogTimestamp,
  formatNextAlarmSummary,
  formatTime12Hour,
} from '../utils/scheduleMath';

export interface ActiveOverlayState {
  running: boolean;
  scenario: SimulationScenario;
  phase:
    | 'launching'
    | 'lock_screen'
    | 'login_filling'
    | 'login_clicking'
    | 'otp_prompt'
    | 'searching_attendance'
    | 'tapping_attendance'
    | 'timeout_reached'
    | 'completed';
  countdownSeconds: number;
  statusMessage: string;
  matchedLabel?: string;
}

export interface HeadsUpNotification {
  id: number;
  title: string;
  body: string;
  priority: 'high' | 'default';
  targetAppLabel: string;
}

type AndroidSettingsScreen = null | 'accessibility' | 'exact_alarm' | 'battery';

interface AndroidPhonePreviewProps {
  config: ScheduleConfig;
  permissions: PermissionState;
  installedApps: InstalledApp[];
  logs: ActivityLogEntry[];
  overlay: ActiveOverlayState | null;
  notification: HeadsUpNotification | null;
  onDismissNotification: () => void;
  onConfigChange: (next: ScheduleConfig) => void;
  onPermissionsChange: (next: PermissionState) => void;
  onClearCredentials: () => void;
  onClearLogs: () => void;
  onTestRunNow: () => void;
  onStopSimulation: () => void;
}

export const AndroidPhonePreview: React.FC<AndroidPhonePreviewProps> = ({
  config,
  permissions,
  installedApps,
  logs,
  overlay,
  notification,
  onDismissNotification,
  onConfigChange,
  onPermissionsChange,
  onClearCredentials,
  onClearLogs,
  onTestRunNow,
  onStopSimulation,
}) => {
  const [activeTab, setActiveTab] = useState<'setup' | 'logs'>('setup');
  const [settingsScreen, setSettingsScreen] = useState<AndroidSettingsScreen>(null);
  const [showAppPicker, setShowAppPicker] = useState(false);
  const [appSearch, setAppSearch] = useState('');
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [draftHour, setDraftHour] = useState(config.hour);
  const [draftMinute, setDraftMinute] = useState(config.minute);
  const [showPassword, setShowPassword] = useState(false);
  const [logFilter, setLogFilter] = useState<'ALL' | RunStatus>('ALL');
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const nextAlarmDate = useMemo(() => computeNextAlarmDate(config), [config]);
  const nextAlarmText = useMemo(() => formatNextAlarmSummary(nextAlarmDate), [nextAlarmDate]);
  const formattedTime = formatTime12Hour(config.hour, config.minute);

  const filteredApps = useMemo(() => {
    const q = appSearch.trim().toLowerCase();
    if (!q) return installedApps;
    return installedApps.filter(
      (app) =>
        app.label.toLowerCase().includes(q) ||
        app.packageName.toLowerCase().includes(q)
    );
  }, [installedApps, appSearch]);

  const filteredLogs = useMemo(() => {
    if (logFilter === 'ALL') return logs;
    return logs.filter((entry) => entry.status === logFilter);
  }, [logs, logFilter]);

  const toggleDay = (day: DayKey) => {
    const exists = config.activeDays.includes(day);
    const nextDays = exists
      ? config.activeDays.filter((d) => d !== day)
      : [...config.activeDays, day];
    onConfigChange({ ...config, activeDays: nextDays });
  };

  const openTimePicker = () => {
    setDraftHour(config.hour);
    setDraftMinute(config.minute);
    setShowTimePicker(true);
  };

  const saveTimePicker = () => {
    onConfigChange({ ...config, hour: draftHour, minute: draftMinute });
    setShowTimePicker(false);
  };

  const canRunTest = Boolean(config.targetPackageName.trim()) && permissions.accessibilityGranted;

  return (
    <div className="mx-auto w-full max-w-[392px]">
      {/* Realistic Android Device Bezel */}
      <div className="relative overflow-hidden rounded-[40px] border-[8px] border-[#181C20] bg-[#F5F7F5] shadow-[0_24px_60px_-20px_rgba(15,23,42,0.28)]">
        {/* Android Status Bar */}
        <div className="relative z-20 flex h-9 items-center justify-between bg-[#F5F7F5] px-6 text-[12px] font-medium text-[#191C1A] tabular-nums">
          <span>08:59</span>
          <div className="h-4 w-4 rounded-full bg-[#181C20]" aria-hidden="true" />
          <div className="flex items-center gap-1.5 text-[11px] text-[#404944]">
            <span>5G</span>
            <span>94%</span>
          </div>
        </div>

        {/* High-Priority Heads-Up Android Notification Banner */}
        {notification && (
          <div className="absolute left-3 right-3 top-10 z-40 rounded-2xl border border-[#D4DCE0] bg-white p-3.5 shadow-[0_14px_34px_rgba(15,23,42,0.22)]">
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-start gap-2.5">
                <div
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                    notification.priority === 'high'
                      ? 'bg-[#FEF3C7] text-[#B45309]'
                      : 'bg-[#DCFCE7] text-[#15803D]'
                  }`}
                >
                  {notification.priority === 'high' ? (
                    <BellRing className="h-4 w-4" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-[#4B5563]">
                    Attendance Assistant · {notification.priority === 'high' ? 'High Priority' : 'Now'}
                  </p>
                  <p className="mt-0.5 text-[13px] font-semibold text-[#111827]">
                    {notification.title}
                  </p>
                  <p className="mt-0.5 text-[12px] leading-snug text-[#4B5563]">
                    {notification.body}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onDismissNotification}
                aria-label="Dismiss notification"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Viewport Container (Fixed height matching standard Android phone aspect) */}
        <div className="relative flex h-[670px] flex-col bg-[#F5F7F5]">
          {/* Sub-screen: Simulated Android System Settings */}
          {settingsScreen ? (
            <div className="flex h-full flex-col bg-white">
              <div className="flex h-14 items-center gap-3 border-b border-[#E5E8EE] px-4">
                <button
                  type="button"
                  onClick={() => setSettingsScreen(null)}
                  className="flex h-10 w-10 items-center justify-center rounded-full text-[#191C1A] hover:bg-[#F1F5F2]"
                  aria-label="Back to Attendance Assistant"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <div className="min-w-0">
                  <p className="text-[11px] text-[#52605A]">Android System Settings</p>
                  <h3 className="truncate text-[15px] font-semibold text-[#191C1A]">
                    {settingsScreen === 'accessibility' && 'Accessibility Service'}
                    {settingsScreen === 'exact_alarm' && 'Alarms & reminders'}
                    {settingsScreen === 'battery' && 'Battery optimization'}
                  </h3>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-5">
                {settingsScreen === 'accessibility' && (
                  <div className="space-y-5">
                    <div className="rounded-2xl bg-[#ECF5F0] p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-[15px] font-semibold text-[#111827]">
                            Use Attendance Assistant
                          </p>
                          <p className="mt-0.5 text-[12px] text-[#404944]">
                            BIND_ACCESSIBILITY_SERVICE
                          </p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={permissions.accessibilityGranted}
                          onClick={() =>
                            onPermissionsChange({
                              ...permissions,
                              accessibilityGranted: !permissions.accessibilityGranted,
                            })
                          }
                          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                            permissions.accessibilityGranted ? 'bg-[#1B6B50]' : 'bg-[#9CA3AF]'
                          }`}
                        >
                          <span
                            className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                              permissions.accessibilityGranted ? 'left-6' : 'left-1'
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2 text-[13px] leading-relaxed text-[#404944]">
                      <p className="font-medium text-[#191C1A]">What this service can observe:</p>
                      <p>
                        Monitors only your chosen attendance package during scheduled check-ins or manual test runs to fill optional saved credentials and tap your configured Check-In label.
                      </p>
                      <p>
                        Stops immediately if the screen is locked, an OTP or biometric prompt appears, or no button matches within 15 seconds.
                      </p>
                    </div>
                  </div>
                )}

                {settingsScreen === 'exact_alarm' && (
                  <div className="space-y-5">
                    <div className="rounded-2xl bg-[#ECF5F0] p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-[15px] font-semibold text-[#111827]">
                            Allow setting alarms and reminders
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-[#404944]">
                            SCHEDULE_EXACT_ALARM
                          </p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={permissions.exactAlarmGranted}
                          onClick={() =>
                            onPermissionsChange({
                              ...permissions,
                              exactAlarmGranted: !permissions.exactAlarmGranted,
                            })
                          }
                          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                            permissions.exactAlarmGranted ? 'bg-[#1B6B50]' : 'bg-[#9CA3AF]'
                          }`}
                        >
                          <span
                            className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                              permissions.exactAlarmGranted ? 'left-6' : 'left-1'
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                    <p className="text-[13px] leading-relaxed text-[#404944]">
                      Allows Attendance Assistant to invoke AlarmManager.setExactAndAllowWhileIdle() so your check-in fires on time every active weekday.
                    </p>
                  </div>
                )}

                {settingsScreen === 'battery' && (
                  <div className="space-y-5">
                    <div className="rounded-2xl bg-[#ECF5F0] p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-[15px] font-semibold text-[#111827]">
                            Unrestricted background usage
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-[#404944]">
                            REQUEST_IGNORE_BATTERY_OPTIMIZATIONS
                          </p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={permissions.batteryOptimizationExempt}
                          onClick={() =>
                            onPermissionsChange({
                              ...permissions,
                              batteryOptimizationExempt: !permissions.batteryOptimizationExempt,
                            })
                          }
                          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                            permissions.batteryOptimizationExempt ? 'bg-[#1B6B50]' : 'bg-[#9CA3AF]'
                          }`}
                        >
                          <span
                            className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                              permissions.batteryOptimizationExempt ? 'left-6' : 'left-1'
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                    <p className="text-[13px] leading-relaxed text-[#404944]">
                      Prevents Android Doze mode and OEM battery savers from deferring your scheduled morning check-in alarm.
                    </p>
                  </div>
                )}
              </div>

              <div className="border-t border-[#E5E8EE] p-4">
                <button
                  type="button"
                  onClick={() => setSettingsScreen(null)}
                  className="flex h-11 w-full items-center justify-center rounded-xl bg-[#1B6B50] text-[14px] font-medium text-white hover:bg-[#155640]"
                >
                  Return to Attendance Assistant
                </button>
              </div>
            </div>
          ) : overlay ? (
            /* Live Simulated Target App Automation Overlay */
            <div className="flex h-full flex-col bg-[#111827] text-white">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-white">
                    {overlay.phase === 'lock_screen'
                      ? 'Android Keyguard Lock Screen'
                      : config.targetAppLabel || config.targetPackageName}
                  </p>
                  <p className="truncate font-mono text-[11px] text-slate-400">
                    {overlay.phase === 'lock_screen'
                      ? 'KeyguardManager.isKeyguardLocked == true'
                      : config.targetPackageName}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[12px] text-amber-300 tabular-nums">
                    {overlay.countdownSeconds}s
                  </span>
                  <button
                    type="button"
                    onClick={onStopSimulation}
                    className="rounded-lg border border-white/20 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-white/10"
                  >
                    Close
                  </button>
                </div>
              </div>

              <div className="flex flex-1 flex-col items-center justify-center p-5">
                {overlay.phase === 'lock_screen' && (
                  <div className="w-full rounded-2xl border border-amber-500/40 bg-slate-900 p-5 text-center">
                    <Lock className="mx-auto h-10 w-10 text-amber-400" />
                    <p className="mt-3 text-[16px] font-semibold">Screen Locked</p>
                    <p className="mt-1.5 text-[12px] leading-relaxed text-slate-300">
                      Automation stopped safely without attempting UI interaction. A high-priority notification was sent.
                    </p>
                  </div>
                )}

                {overlay.phase === 'launching' && (
                  <div className="w-full rounded-2xl border border-white/10 bg-slate-900 p-6 text-center">
                    <Smartphone className="mx-auto h-9 w-9 text-[#8AD6B5]" />
                    <p className="mt-3 text-[15px] font-semibold">
                      Launching {config.targetAppLabel || config.targetPackageName}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-slate-400">
                      PackageManager.getLaunchIntentForPackage()
                    </p>
                  </div>
                )}

                {(overlay.phase === 'login_filling' || overlay.phase === 'login_clicking') && (
                  <div className="w-full rounded-2xl bg-white p-5 text-[#111827] shadow-lg">
                    <p className="text-[15px] font-semibold">
                      {config.targetAppLabel || 'Attendance App'} Sign In
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#6B7280]">
                      AccessibilityService detected login form
                    </p>
                    <div className="mt-4 space-y-3">
                      <div>
                        <label className="block text-[11px] font-medium text-[#4B5563]">
                          Work Email
                        </label>
                        <div className="mt-1 rounded-lg border border-[#1B6B50] bg-[#ECF5F0]/60 px-3 py-2 font-mono text-[12px] text-[#111827]">
                          {config.username || 'alex.patel@company.com'}
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#4B5563]">
                          Password
                        </label>
                        <div className="mt-1 rounded-lg border border-[#1B6B50] bg-[#ECF5F0]/60 px-3 py-2 font-mono text-[12px] text-[#111827]">
                          ••••••••••••
                        </div>
                      </div>
                      <div
                        className={`mt-2 flex h-10 items-center justify-center rounded-lg text-[13px] font-semibold transition-transform ${
                          overlay.phase === 'login_clicking'
                            ? 'scale-[0.97] bg-[#14533D] text-white ring-2 ring-[#8AD6B5]'
                            : 'bg-[#1B6B50] text-white'
                        }`}
                      >
                        {overlay.matchedLabel || 'Sign In'}
                      </div>
                    </div>
                  </div>
                )}

                {overlay.phase === 'otp_prompt' && (
                  <div className="w-full rounded-2xl bg-white p-5 text-center text-[#111827]">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FEF3C7] text-[#B45309]">
                      <Fingerprint className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-[15px] font-semibold">
                      Two-Factor / Biometric Verification
                    </p>
                    <p className="mt-1 text-[12px] leading-relaxed text-[#4B5563]">
                      Enter 6-digit OTP or confirm fingerprint to continue.
                    </p>
                    <div className="mt-4 rounded-xl bg-[#FEF3C7] px-3 py-2 text-[12px] font-medium text-[#92400E]">
                      Automation halted safely · High-priority alert dispatched
                    </div>
                  </div>
                )}

                {(overlay.phase === 'searching_attendance' ||
                  overlay.phase === 'tapping_attendance' ||
                  overlay.phase === 'completed') && (
                  <div className="w-full rounded-2xl bg-white p-5 text-[#111827]">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[15px] font-semibold">
                          {config.targetAppLabel || 'Attendance Portal'}
                        </p>
                        <p className="text-[11px] text-[#6B7280]">Today · Shift 09:00 – 18:00</p>
                      </div>
                      <span className="font-mono text-[12px] font-medium text-[#1B6B50] tabular-nums">
                        {formattedTime}
                      </span>
                    </div>

                    <div className="mt-5 rounded-xl border border-[#E5E8EE] bg-[#F8FAFC] p-4 text-center">
                      {overlay.phase === 'completed' ? (
                        <>
                          <CheckCircle2 className="mx-auto h-10 w-10 text-[#15803D]" />
                          <p className="mt-2 text-[15px] font-semibold text-[#15803D]">
                            Checked In Successfully
                          </p>
                          <p className="mt-1 text-[12px] text-[#4B5563]">
                            Logged to Room database as Success
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="text-[12px] text-[#4B5563]">
                            {overlay.phase === 'tapping_attendance'
                              ? 'Matched AccessibilityNodeInfo · Executing ACTION_CLICK'
                              : 'Scanning view hierarchy for attendance button...'}
                          </p>
                          <div
                            className={`mt-3 flex h-11 items-center justify-center rounded-xl text-[13px] font-semibold transition-all ${
                              overlay.phase === 'tapping_attendance'
                                ? 'scale-[0.97] bg-[#14533D] text-white ring-4 ring-[#A6F2D1]'
                                : 'bg-[#1B6B50] text-white'
                            }`}
                          >
                            {overlay.matchedLabel || 'Mark Attendance'}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {overlay.phase === 'timeout_reached' && (
                  <div className="w-full rounded-2xl border border-red-400/40 bg-slate-900 p-5 text-center">
                    <AlertTriangle className="mx-auto h-10 w-10 text-amber-400" />
                    <p className="mt-3 text-[15px] font-semibold text-white">
                      15-Second Watchdog Timeout
                    </p>
                    <p className="mt-1.5 text-[12px] leading-relaxed text-slate-300">
                      Expected button label was not found within 15 seconds. Automation stopped safely and notified the user.
                    </p>
                  </div>
                )}
              </div>

              <div className="border-t border-white/10 bg-slate-950/70 px-4 py-3 text-[12px] text-slate-300">
                {overlay.statusMessage}
              </div>
            </div>
          ) : (
            /* Main Attendance Assistant Material 3 Scaffold */
            <>
              {/* Material 3 TopAppBar */}
              <div className="flex h-14 shrink-0 items-center justify-between bg-[#F5F7F5] px-4">
                <h2 className="text-[18px] font-semibold tracking-tight text-[#171D1A]">
                  {activeTab === 'setup' ? 'Attendance Assistant' : 'Activity Log'}
                </h2>
                {activeTab === 'logs' && logs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowClearConfirm(true)}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-[#404944] hover:bg-[#E4ECE7]"
                    aria-label="Clear activity logs"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Scrollable Screen Body */}
              <div className="thin-scroll flex-1 overflow-y-auto px-3.5 pb-4">
                {activeTab === 'setup' ? (
                  <div className="space-y-3">
                    {/* Master On/Off Switch Card */}
                    <div
                      className={`rounded-2xl border p-4 transition-colors ${
                        config.masterEnabled
                          ? 'border-[#B6DFCD] bg-[#E2F4EC]'
                          : 'border-[#E2E7E4] bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[15px] font-semibold text-[#111827]">
                            {config.masterEnabled ? 'Schedule Active' : 'Schedule Paused'}
                          </p>
                          <p className="mt-0.5 text-[12px] text-[#404944] tabular-nums">
                            {config.masterEnabled
                              ? `Next exact alarm: ${nextAlarmText}`
                              : 'Turn on to schedule daily check-ins'}
                          </p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={config.masterEnabled}
                          aria-label="Master automation switch"
                          onClick={() =>
                            onConfigChange({
                              ...config,
                              masterEnabled: !config.masterEnabled,
                            })
                          }
                          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                            config.masterEnabled ? 'bg-[#1B6B50]' : 'bg-[#94A3B8]'
                          }`}
                        >
                          <span
                            className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                              config.masterEnabled ? 'left-6' : 'left-1'
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Permissions & Status Card */}
                    <div className="rounded-2xl border border-[#E2E7E4] bg-white p-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-[14px] font-semibold text-[#171D1A]">
                          Permissions & Status
                        </h3>
                        <span className="text-[11px] font-medium text-[#52605A] tabular-nums">
                          {[
                            permissions.accessibilityGranted,
                            permissions.exactAlarmGranted,
                            permissions.batteryOptimizationExempt,
                          ].filter(Boolean).length}
                          /3 granted
                        </span>
                      </div>

                      <div className="mt-3 divide-y divide-[#EEF2EF]">
                        <PermissionRow
                          title="Accessibility Service"
                          granted={permissions.accessibilityGranted}
                          onOpenSettings={() => setSettingsScreen('accessibility')}
                        />
                        <PermissionRow
                          title="Exact Alarm Permission"
                          granted={permissions.exactAlarmGranted}
                          onOpenSettings={() => setSettingsScreen('exact_alarm')}
                        />
                        <PermissionRow
                          title="Battery Optimization Exempt"
                          granted={permissions.batteryOptimizationExempt}
                          onOpenSettings={() => setSettingsScreen('battery')}
                        />
                      </div>
                    </div>

                    {/* Target App & Schedule Card */}
                    <div className="rounded-2xl border border-[#E2E7E4] bg-white p-4 space-y-3.5">
                      <h3 className="text-[14px] font-semibold text-[#171D1A]">
                        Target App & Schedule
                      </h3>

                      {/* Target App Package Input + App Picker */}
                      <div>
                        <label
                          htmlFor="phone-pkg-input"
                          className="block text-[11px] font-medium text-[#52605A]"
                        >
                          Target App Package Name
                        </label>
                        <div className="mt-1 flex gap-2">
                          <input
                            id="phone-pkg-input"
                            type="text"
                            value={config.targetPackageName}
                            onChange={(e) =>
                              onConfigChange({
                                ...config,
                                targetPackageName: e.target.value,
                                targetAppLabel: e.target.value,
                              })
                            }
                            placeholder="com.zoho.people"
                            className="h-10 min-w-0 flex-1 rounded-xl border border-[#CBD5E1] bg-white px-3 font-mono text-[12px] text-[#111827] focus:border-[#1B6B50] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowAppPicker(true)}
                            className="h-10 shrink-0 rounded-xl border border-[#CBD5E1] bg-[#F8FAF9] px-3 text-[12px] font-medium text-[#171D1A] hover:bg-[#ECF2EE]"
                          >
                            Pick App
                          </button>
                        </div>
                      </div>

                      {/* Scheduled Check-In Time */}
                      <div className="flex items-center justify-between pt-0.5">
                        <div>
                          <p className="text-[13px] font-medium text-[#171D1A]">
                            Scheduled Check-In Time
                          </p>
                          <p className="text-[11px] text-[#52605A]">
                            Exact AlarmManager trigger
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={openTimePicker}
                          className="flex h-10 items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAF9] px-3 text-[13px] font-semibold text-[#1B6B50] tabular-nums hover:bg-[#ECF2EE]"
                        >
                          <Clock className="h-3.5 w-3.5" />
                          <span>{formattedTime}</span>
                        </button>
                      </div>

                      {/* Active Days Mon–Sun */}
                      <div>
                        <p className="text-[12px] font-medium text-[#171D1A]">Active Days</p>
                        <div className="mt-2 grid grid-cols-7 gap-1">
                          {ALL_DAYS.map((day) => {
                            const active = config.activeDays.includes(day.key);
                            return (
                              <button
                                key={day.key}
                                type="button"
                                onClick={() => toggleDay(day.key)}
                                aria-pressed={active}
                                className={`flex h-9 items-center justify-center rounded-lg text-[11px] font-semibold transition-colors ${
                                  active
                                    ? 'bg-[#1B6B50] text-white'
                                    : 'border border-[#DCE3DE] bg-[#F8FAF9] text-[#404944] hover:bg-[#ECF2EE]'
                                }`}
                              >
                                {day.short}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Configurable Button Labels */}
                      <div className="border-t border-[#EEF2EF] pt-3 space-y-2.5">
                        <div>
                          <label
                            htmlFor="phone-login-labels"
                            className="block text-[11px] font-medium text-[#52605A]"
                          >
                            Login Button Labels
                          </label>
                          <input
                            id="phone-login-labels"
                            type="text"
                            value={config.loginButtonLabels}
                            onChange={(e) =>
                              onConfigChange({ ...config, loginButtonLabels: e.target.value })
                            }
                            className="mt-1 h-9 w-full rounded-lg border border-[#CBD5E1] px-2.5 text-[12px] text-[#111827] focus:border-[#1B6B50] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="phone-attendance-labels"
                            className="block text-[11px] font-medium text-[#52605A]"
                          >
                            Attendance Button Labels
                          </label>
                          <input
                            id="phone-attendance-labels"
                            type="text"
                            value={config.attendanceButtonLabels}
                            onChange={(e) =>
                              onConfigChange({
                                ...config,
                                attendanceButtonLabels: e.target.value,
                              })
                            }
                            className="mt-1 h-9 w-full rounded-lg border border-[#CBD5E1] px-2.5 text-[12px] text-[#111827] focus:border-[#1B6B50] focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Optional Encrypted Credentials Card */}
                    <div className="rounded-2xl border border-[#E2E7E4] bg-white p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <KeyRound className="h-3.5 w-3.5 text-[#1B6B50]" />
                            <h3 className="text-[14px] font-semibold text-[#171D1A]">
                              Optional Credentials
                            </h3>
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#52605A]">
                            EncryptedSharedPreferences · AES-256-GCM
                          </p>
                        </div>
                        {(config.username || config.password) && (
                          <button
                            type="button"
                            onClick={onClearCredentials}
                            className="text-[11px] font-medium text-[#B91C1C] hover:underline"
                          >
                            Clear
                          </button>
                        )}
                      </div>

                      <input
                        type="text"
                        value={config.username}
                        onChange={(e) =>
                          onConfigChange({ ...config, username: e.target.value })
                        }
                        placeholder="Username or Email (optional)"
                        className="h-10 w-full rounded-xl border border-[#CBD5E1] px-3 text-[12px] text-[#111827] focus:border-[#1B6B50] focus:outline-none"
                      />

                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={config.password}
                          onChange={(e) =>
                            onConfigChange({ ...config, password: e.target.value })
                          }
                          placeholder="Password (optional)"
                          className="h-10 w-full rounded-xl border border-[#CBD5E1] pl-3 pr-10 text-[12px] text-[#111827] focus:border-[#1B6B50] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-lg text-[#52605A] hover:bg-[#F1F5F2]"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Test Run Now Primary CTA */}
                    <button
                      type="button"
                      onClick={onTestRunNow}
                      disabled={!canRunTest}
                      className={`flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-[14px] font-semibold transition-colors ${
                        canRunTest
                          ? 'bg-[#1B6B50] text-white hover:bg-[#155640] active:scale-[0.99]'
                          : 'cursor-not-allowed bg-[#D1D5DB] text-[#6B7280]'
                      }`}
                    >
                      <Play className="h-4 w-4 fill-current" />
                      <span>Test Run Now</span>
                    </button>
                    {!permissions.accessibilityGranted && (
                      <p className="text-center text-[11px] text-[#B91C1C]">
                        Enable Accessibility Service above to run automation
                      </p>
                    )}
                  </div>
                ) : (
                  /* Activity Log Tab */
                  <div className="space-y-3">
                    {/* Interactive Filter Controls */}
                    <div className="grid grid-cols-4 gap-1 rounded-xl bg-[#E9EFEC] p-1">
                      {(
                        [
                          { id: 'ALL', label: 'All' },
                          { id: 'SUCCESS', label: 'Success' },
                          { id: 'NEEDS_MANUAL_ACTION', label: 'Manual' },
                          { id: 'FAILED', label: 'Failed' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setLogFilter(tab.id)}
                          className={`h-8 rounded-lg text-[11px] font-semibold transition-colors ${
                            logFilter === tab.id
                              ? 'bg-white text-[#111827] shadow-xs'
                              : 'text-[#4B5563] hover:text-[#111827]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {filteredLogs.length === 0 ? (
                      <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E2E7E4] bg-white px-4 py-12 text-center">
                        <History className="h-7 w-7 text-[#9CA3AF]" />
                        <p className="mt-2.5 text-[14px] font-semibold text-[#171D1A]">
                          No matching runs logged
                        </p>
                        <p className="mt-1 text-[12px] text-[#52605A]">
                          Scheduled alarms and manual tests are saved locally in Room.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('setup');
                            if (canRunTest) onTestRunNow();
                          }}
                          className="mt-4 rounded-xl bg-[#1B6B50] px-4 py-2 text-[12px] font-medium text-white hover:bg-[#155640]"
                        >
                          Run Test Check-In
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {filteredLogs.map((entry) => (
                          <div
                            key={entry.id}
                            className="rounded-2xl border border-[#E2E7E4] bg-white p-3.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                {entry.status === 'SUCCESS' && (
                                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
                                )}
                                {entry.status === 'NEEDS_MANUAL_ACTION' && (
                                  <AlertTriangle className="h-4 w-4 shrink-0 text-[#B45309]" />
                                )}
                                {entry.status === 'FAILED' && (
                                  <XCircle className="h-4 w-4 shrink-0 text-[#B91C1C]" />
                                )}
                                <span
                                  className={`text-[12px] font-semibold ${
                                    entry.status === 'SUCCESS'
                                      ? 'text-[#15803D]'
                                      : entry.status === 'NEEDS_MANUAL_ACTION'
                                        ? 'text-[#B45309]'
                                        : 'text-[#B91C1C]'
                                  }`}
                                >
                                  {entry.status === 'SUCCESS'
                                    ? 'Success'
                                    : entry.status === 'NEEDS_MANUAL_ACTION'
                                      ? 'Needs Manual Action'
                                      : 'Failed'}
                                </span>
                              </div>
                              <span className="text-[11px] text-[#52605A]">
                                {entry.triggerSource === 'SCHEDULED_ALARM'
                                  ? 'Scheduled Alarm'
                                  : 'Manual Test'}
                              </span>
                            </div>

                            <p className="mt-1.5 text-[12.5px] leading-snug text-[#1F2937]">
                              {entry.reason}
                            </p>

                            <p className="mt-2 font-mono text-[10.5px] text-[#6B7280] tabular-nums">
                              {formatLogTimestamp(entry.timestampMillis)} · {entry.targetPackage}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Material 3 Bottom NavigationBar */}
              <div className="grid h-16 shrink-0 grid-cols-2 border-t border-[#E2E7E4] bg-white px-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('setup')}
                  className="flex flex-col items-center justify-center gap-1"
                >
                  <div
                    className={`flex h-7 w-14 items-center justify-center rounded-full transition-colors ${
                      activeTab === 'setup' ? 'bg-[#D6EFE4] text-[#114835]' : 'text-[#52605A]'
                    }`}
                  >
                    <ShieldCheck className="h-4 w-4" />
                  </div>
                  <span
                    className={`text-[11px] font-medium ${
                      activeTab === 'setup' ? 'text-[#111827]' : 'text-[#52605A]'
                    }`}
                  >
                    Setup & Schedule
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('logs')}
                  className="flex flex-col items-center justify-center gap-1"
                >
                  <div
                    className={`flex h-7 w-14 items-center justify-center rounded-full transition-colors ${
                      activeTab === 'logs' ? 'bg-[#D6EFE4] text-[#114835]' : 'text-[#52605A]'
                    }`}
                  >
                    <History className="h-4 w-4" />
                  </div>
                  <span
                    className={`text-[11px] font-medium ${
                      activeTab === 'logs' ? 'text-[#111827]' : 'text-[#52605A]'
                    }`}
                  >
                    Activity Log ({logs.length})
                  </span>
                </button>
              </div>
            </>
          )}

          {/* Installed App Picker Sheet */}
          {showAppPicker && (
            <div className="absolute inset-0 z-30 flex items-end bg-black/45">
              <div className="flex max-h-[82%] w-full flex-col rounded-t-3xl bg-white p-4 shadow-xl">
                <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#CBD5E1]" />
                <div className="flex items-center justify-between">
                  <h3 className="text-[15px] font-semibold text-[#111827]">
                    Select Installed App
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAppPicker(false)}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#52605A] hover:bg-[#F1F5F2]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="relative mt-3">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6B7280]" />
                  <input
                    type="text"
                    value={appSearch}
                    onChange={(e) => setAppSearch(e.target.value)}
                    placeholder="Search app or package name"
                    className="h-9 w-full rounded-xl border border-[#CBD5E1] pl-9 pr-3 text-[12px] text-[#111827] focus:border-[#1B6B50] focus:outline-none"
                  />
                </div>

                <div className="thin-scroll mt-3 flex-1 divide-y divide-[#EEF2EF] overflow-y-auto">
                  {filteredApps.map((app) => (
                    <button
                      key={app.packageName}
                      type="button"
                      onClick={() => {
                        onConfigChange({
                          ...config,
                          targetPackageName: app.packageName,
                          targetAppLabel: app.label,
                        });
                        setShowAppPicker(false);
                      }}
                      className="flex w-full items-center gap-3 py-2.5 text-left hover:bg-[#F5F7F5]"
                    >
                      <div
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[13px] font-bold text-white"
                        style={{ backgroundColor: app.accentColor }}
                      >
                        {app.label.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold text-[#111827]">
                          {app.label}
                        </p>
                        <p className="truncate font-mono text-[11px] text-[#52605A]">
                          {app.packageName}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Material 3 Time Picker Dialog */}
          {showTimePicker && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/45 p-5">
              <div className="w-full rounded-3xl bg-white p-5 shadow-xl">
                <h3 className="text-[15px] font-semibold text-[#111827]">
                  Select Check-In Time
                </h3>
                <p className="mt-0.5 text-[12px] text-[#52605A]">
                  AlarmManager triggers at this local time on active days.
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="picker-hour"
                      className="block text-[11px] font-medium text-[#52605A]"
                    >
                      Hour (0–23)
                    </label>
                    <select
                      id="picker-hour"
                      value={draftHour}
                      onChange={(e) => setDraftHour(Number(e.target.value))}
                      className="mt-1 h-11 w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAF9] px-3 font-mono text-[15px] font-semibold text-[#111827] tabular-nums"
                    >
                      {Array.from({ length: 24 }, (_, h) => (
                        <option key={h} value={h}>
                          {String(h).padStart(2, '0')} ({h % 12 === 0 ? 12 : h % 12}{' '}
                          {h >= 12 ? 'PM' : 'AM'})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="picker-minute"
                      className="block text-[11px] font-medium text-[#52605A]"
                    >
                      Minute
                    </label>
                    <select
                      id="picker-minute"
                      value={draftMinute}
                      onChange={(e) => setDraftMinute(Number(e.target.value))}
                      className="mt-1 h-11 w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAF9] px-3 font-mono text-[15px] font-semibold text-[#111827] tabular-nums"
                    >
                      {Array.from({ length: 60 }, (_, m) => (
                        <option key={m} value={m}>
                          {String(m).padStart(2, '0')}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mt-5 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowTimePicker(false)}
                    className="rounded-xl px-4 py-2 text-[13px] font-medium text-[#4B5563] hover:bg-[#F3F4F6]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={saveTimePicker}
                    className="rounded-xl bg-[#1B6B50] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#155640]"
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Clear Activity Log Dialog */}
          {showClearConfirm && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/45 p-5">
              <div className="w-full rounded-3xl bg-white p-5 shadow-xl">
                <h3 className="text-[15px] font-semibold text-[#111827]">Clear Activity Log?</h3>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#52605A]">
                  This deletes all local Room log entries for previous scheduled and test runs.
                </p>
                <div className="mt-5 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowClearConfirm(false)}
                    className="rounded-xl px-4 py-2 text-[13px] font-medium text-[#4B5563] hover:bg-[#F3F4F6]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearLogs();
                      setShowClearConfirm(false);
                    }}
                    className="rounded-xl bg-[#B91C1C] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#991B1B]"
                  >
                    Clear All
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Android Gesture Navigation Pill */}
        <div className="flex h-5 items-center justify-center bg-white">
          <div className="h-1 w-28 rounded-full bg-[#181C20]/30" />
        </div>
      </div>
    </div>
  );
};

interface PermissionRowProps {
  title: string;
  granted: boolean;
  onOpenSettings: () => void;
}

const PermissionRow: React.FC<PermissionRowProps> = ({ title, granted, onOpenSettings }) => {
  return (
    <div className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
      <div className="flex min-w-0 items-center gap-2">
        {granted ? (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
        ) : (
          <XCircle className="h-4 w-4 shrink-0 text-[#B91C1C]" />
        )}
        <div className="min-w-0">
          <p className="truncate text-[12.5px] font-medium text-[#171D1A]">{title}</p>
          <p
            className={`text-[11px] font-medium ${
              granted ? 'text-[#15803D]' : 'text-[#B91C1C]'
            }`}
          >
            {granted ? 'Granted' : 'Missing'}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenSettings}
        className={`h-8 shrink-0 rounded-lg px-2.5 text-[11.5px] font-medium transition-colors whitespace-nowrap ${
          granted
            ? 'text-[#4B5563] hover:bg-[#F1F5F2]'
            : 'border border-[#B91C1C]/30 bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2]'
        }`}
      >
        {granted ? 'Review' : 'Open Settings'}
      </button>
    </div>
  );
};
