export type DayKey = 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN';

export type RunStatus = 'SUCCESS' | 'FAILED' | 'NEEDS_MANUAL_ACTION';

export type TriggerSource = 'SCHEDULED_ALARM' | 'MANUAL_TEST';

export type SimulationScenario =
  | 'STANDARD_LOGIN_AND_CHECKIN'
  | 'ALREADY_SIGNED_IN'
  | 'SCREEN_LOCKED'
  | 'OTP_BIOMETRIC_PROMPT'
  | 'TIMEOUT_15S';

export interface ScheduleConfig {
  masterEnabled: boolean;
  targetPackageName: string;
  targetAppLabel: string;
  hour: number;
  minute: number;
  activeDays: DayKey[];
  username: string;
  password: string;
  loginButtonLabels: string;
  attendanceButtonLabels: string;
}

export interface PermissionState {
  accessibilityGranted: boolean;
  exactAlarmGranted: boolean;
  batteryOptimizationExempt: boolean;
}

export interface InstalledApp {
  packageName: string;
  label: string;
  category: string;
  accentColor: string;
}

export interface ActivityLogEntry {
  id: string;
  timestampMillis: number;
  targetPackage: string;
  targetAppLabel: string;
  triggerSource: TriggerSource;
  status: RunStatus;
  reason: string;
}

export interface AutomationTraceStep {
  id: string;
  title: string;
  detail: string;
  kotlinRef: string;
  filePath: string;
  state: 'pending' | 'active' | 'done' | 'warning' | 'error';
}

export interface AndroidProjectFile {
  path: string;
  name: string;
  folder: 'Gradle' | 'Manifest & XML' | 'Automation Engine' | 'Data & Security' | 'Jetpack Compose UI';
  language: 'kotlin' | 'xml' | 'gradle' | 'properties' | 'yaml' | 'markdown';
  summary: string;
  content: string;
}
