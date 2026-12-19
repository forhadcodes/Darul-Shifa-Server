/**
 * Small formatting helpers shared by doctor profile / slot views.
 * Dates stored as `YYYY-MM-DD` are parsed as local calendar dates (no UTC shift).
 */

export function initialsFor(name: string): string {
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
  return initials || 'DR';
}

function parseCalendarDate(dateStr: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

function todayCalendarDate(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/** `'2026-12-20'` -> `'Sat, 20 Dec 2026'` */
export function formatSlotDate(dateStr: string): string {
  const date = parseCalendarDate(dateStr);
  if (!date) return dateStr;
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/** Short weekday for date tabs, e.g. `'Sat'`. */
export function weekdayShort(dateStr: string): string {
  const date = parseCalendarDate(dateStr);
  if (!date) return '';
  return new Intl.DateTimeFormat('en-GB', { weekday: 'short' }).format(date);
}

/** Day of month for date tabs, e.g. `'20'`. */
export function dayOfMonth(dateStr: string): string {
  const date = parseCalendarDate(dateStr);
  return date ? String(date.getDate()) : '';
}

/** Month short name for date tabs, e.g. `'Dec'`. */
export function monthShort(dateStr: string): string {
  const date = parseCalendarDate(dateStr);
  if (!date) return '';
  return new Intl.DateTimeFormat('en-GB', { month: 'short' }).format(date);
}

/** `'Today'`, `'Tomorrow'`, or `'Sat, 20 Dec'`. */
export function friendlySlotDate(dateStr: string): string {
  const date = parseCalendarDate(dateStr);
  if (!date) return dateStr;

  const today = todayCalendarDate();
  const diffDays = Math.round((date.getTime() - today.getTime()) / 86_400_000);

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';

  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(date);
}

/** `'09:00'` -> `'9:00 AM'` (24-hour or already formatted input). */
export function formatSlotTime(time: string): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return time;
  const hours = Number(match[1]);
  const minutes = match[2];
  if (hours > 23) return time;
  const period = hours >= 12 ? 'PM' : 'AM';
  const displayHour = hours % 12 === 0 ? 12 : hours % 12;
  return `${displayHour}:${minutes} ${period}`;
}

/** `'09:00', '09:30'` -> `'9:00 AM – 9:30 AM'` */
export function formatSlotRange(startTime: string, endTime: string): string {
  return `${formatSlotTime(startTime)} – ${formatSlotTime(endTime)}`;
}

/** ISO timestamp -> `'12 Nov 2026'`. */
export function formatReviewDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}
