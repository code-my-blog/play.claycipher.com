import { describe, expect, it } from 'vitest';
import { dayKey, formatDayLabel, itemsOnDay, playerDayKey, shiftMonth } from './calendarDay';

describe('calendar day filter', () => {
  it('groups a timestamp onto the India calendar day used in saved dates', () => {
    expect(dayKey(Date.UTC(2026, 11, 30, 20, 0, 0))).toBe('2026-12-31');
    expect(playerDayKey(Date.UTC(2026, 11, 31, 3, 0, 0), 'America/New_York')).toBe('2026-12-30');
    expect(playerDayKey(Date.UTC(2026, 11, 31, 6, 0, 0), 'America/New_York')).toBe('2026-12-31');
    expect(formatDayLabel('2026-12-31')).toContain('31');
  });

  it('keeps only the sets and milestones from the chosen day', () => {
    const items = [
      { id: 'morning', at: Date.UTC(2026, 11, 31, 3, 0, 0) },
      { id: 'next-day', at: Date.UTC(2026, 11, 31, 20, 0, 0) },
    ];
    expect(itemsOnDay(items, (item) => item.at, '2026-12-31').map((item) => item.id)).toEqual(['morning']);
    expect(itemsOnDay(items, (item) => item.at, null)).toHaveLength(2);
  });

  it('moves the calendar to the previous or next month', () => {
    expect(shiftMonth(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
    expect(shiftMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
  });
});
