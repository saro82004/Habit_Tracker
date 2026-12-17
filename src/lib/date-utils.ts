import { format, parseISO, subDays } from 'date-fns';
import type { Habit, TimeFormat } from '@/types/database';

/**
 * Returns YYYY-MM-DD in the user's specified IANA timezone (or local runtime fallback).
 */
export function getTodayInTimezone(timezone?: string): string {
  const now = new Date();
  if (!timezone) {
    return format(now, 'yyyy-MM-dd');
  }
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);
    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;
    if (year && month && day) return `${year}-${month}-${day}`;
  } catch {
    // Fallback if invalid timezone string
  }
  return format(now, 'yyyy-MM-dd');
}

/**
 * Returns current HH:mm in the user's specified timezone.
 */
export function getCurrentTimeInTimezone(timezone?: string): string {
  const now = new Date();
  if (!timezone) {
    return format(now, 'HH:mm');
  }
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(now);
  } catch {
    return format(now, 'HH:mm');
  }
}

/**
 * Calculates positive duration in minutes between two HH:mm(:ss) strings.
 * Returns 0 if invalid or end <= start.
 */
export function calculateDurationMinutes(startTime: string, endTime: string): number {
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return 0;
  const diff = eh * 60 + em - (sh * 60 + sm);
  return diff > 0 ? diff : 0;
}

/**
 * Formats minutes as e.g. "1h 30m" or "45m"
 */
export function formatMinutes(minutes: number): string {
  const rounded = Math.max(0, Math.round(minutes));
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/**
 * Formats HH:mm(:ss) into 12h or 24h display string.
 */
export function formatTimeDisplay(timeStr: string | null | undefined, timeFormat: TimeFormat = '12h'): string {
  if (!timeStr) return 'Anytime';
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeStr;
  if (timeFormat === '24h') {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

/**
 * Determines whether a habit is scheduled on a given YYYY-MM-DD date.
 */
export function isHabitScheduledOnDate(habit: Pick<Habit, 'is_active' | 'archived_at' | 'schedule_type' | 'scheduled_days' | 'created_at'>, dateStr: string): boolean {
  if (!habit.is_active) return false;
  if (habit.archived_at && habit.archived_at.slice(0, 10) <= dateStr) return false;
  // Don't count a habit as scheduled before it was created
  if (habit.created_at && habit.created_at.slice(0, 10) > dateStr) return false;

  if (habit.schedule_type === 'daily') return true;
  const date = parseISO(dateStr);
  const dayOfWeek = date.getDay(); // 0=Sun..6=Sat
  return habit.scheduled_days.includes(dayOfWeek);
}

/**
 * Checks if a scheduled habit's start_time is still in the future for today.
 * Used so future habits are NOT counted as missed!
 */
export function isHabitInFutureToday(
  habit: Pick<Habit, 'start_time'>,
  dateStr: string,
  todayStr: string,
  currentTimeHHMM: string
): boolean {
  if (dateStr > todayStr) return true;
  if (dateStr < todayStr) return false;
  if (!habit.start_time) return false;
  return habit.start_time.slice(0, 5) > currentTimeHHMM;
}

/**
 * Returns an array of YYYY-MM-DD strings for the last `days` ending on `endDateStr`.
 */
export function getPastDateRange(endDateStr: string, days: number): string[] {
  const end = parseISO(endDateStr);
  const result: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    result.push(format(subDays(end, i), 'yyyy-MM-dd'));
  }
  return result;
}
