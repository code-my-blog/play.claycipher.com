export const REPORT_TIME_ZONE = 'Asia/Kolkata';

export function dayKey(timestamp: number, timeZone = REPORT_TIME_ZONE): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(timestamp));
}

export function todayKey(now = Date.now(), timeZone = REPORT_TIME_ZONE): string {
  return dayKey(now, timeZone);
}

export function playerDayKey(timestamp: number, timeZone?: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    ...(timeZone ? { timeZone } : {}),
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(timestamp));
}

export function parseDayKey(value: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day };
}

export function formatDayLabel(value: string): string {
  const parsed = parseDayKey(value);
  if (!parsed) return value;
  const stamp = Date.UTC(parsed.year, parsed.month - 1, parsed.day, 12);
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(stamp));
}

export function monthLabel(year: number, month: number): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  }).format(new Date(Date.UTC(year, month - 1, 1, 12)));
}

export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const next = new Date(Date.UTC(year, month - 1 + delta, 1, 12));
  return { year: next.getUTCFullYear(), month: next.getUTCMonth() + 1 };
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function weekdayIndex(year: number, month: number, day: number): number {
  return new Date(Date.UTC(year, month - 1, day, 12)).getUTCDay();
}

export function itemsOnDay<T>(items: T[], stamp: (item: T) => number, selectedDay: string | null): T[] {
  if (!selectedDay) return items;
  return items.filter((item) => dayKey(stamp(item)) === selectedDay);
}
