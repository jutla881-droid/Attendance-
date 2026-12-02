import { DayKey, ScheduleConfig } from '../types/attendance';

const JS_DAY_TO_KEY: DayKey[] = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

export const ALL_DAYS: { key: DayKey; short: string; full: string }[] = [
  { key: 'MON', short: 'Mon', full: 'Monday' },
  { key: 'TUE', short: 'Tue', full: 'Tuesday' },
  { key: 'WED', short: 'Wed', full: 'Wednesday' },
  { key: 'THU', short: 'Thu', full: 'Thursday' },
  { key: 'FRI', short: 'Fri', full: 'Friday' },
  { key: 'SAT', short: 'Sat', full: 'Saturday' },
  { key: 'SUN', short: 'Sun', full: 'Sunday' },
];

export function formatTime12Hour(hour: number, minute: number): string {
  const period = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  const paddedMin = String(minute).padStart(2, '0');
  const paddedHr = String(displayHour).padStart(2, '0');
  return `${paddedHr}:${paddedMin} ${period}`;
}

export function computeNextAlarmDate(config: ScheduleConfig, now = new Date()): Date | null {
  if (!config.masterEnabled || config.activeDays.length === 0 || !config.targetPackageName.trim()) {
    return null;
  }

  for (let offset = 0; offset <= 7; offset++) {
    const candidate = new Date(now);
    candidate.setDate(now.getDate() + offset);
    candidate.setHours(config.hour, config.minute, 0, 0);

    const dayKey = JS_DAY_TO_KEY[candidate.getDay()];
    if (config.activeDays.includes(dayKey) && candidate.getTime() > now.getTime()) {
      return candidate;
    }
  }
  return null;
}

export function formatNextAlarmSummary(date: Date | null): string {
  if (!date) return 'No exact alarm scheduled';
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatLogTimestamp(timestampMillis: number): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(timestampMillis));
}
