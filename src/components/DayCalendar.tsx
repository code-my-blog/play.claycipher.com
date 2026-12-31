import { useMemo, useState } from 'react';
import {
  daysInMonth,
  formatDayLabel,
  monthLabel,
  parseDayKey,
  shiftMonth,
  todayKey,
  weekdayIndex,
} from '../engine/calendarDay';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface DayCalendarProps {
  markedDays: string[];
  selectedDay: string | null;
  onSelectDay: (day: string | null) => void;
}

export function DayCalendar({ markedDays, selectedDay, onSelectDay }: DayCalendarProps) {
  const marked = useMemo(() => new Set(markedDays), [markedDays]);
  const initial = parseDayKey(selectedDay ?? todayKey()) ?? parseDayKey(todayKey())!;
  const [cursor, setCursor] = useState({ year: initial.year, month: initial.month });
  const blanks = weekdayIndex(cursor.year, cursor.month, 1);
  const count = daysInMonth(cursor.year, cursor.month);

  return (
    <section className="day-calendar" aria-label="Pick a day">
      <div className="day-calendar-head">
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => setCursor((current) => shiftMonth(current.year, current.month, -1))}
        >
          Previous month
        </button>
        <strong>{monthLabel(cursor.year, cursor.month)}</strong>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => setCursor((current) => shiftMonth(current.year, current.month, 1))}
        >
          Next month
        </button>
      </div>
      <label className="day-calendar-date">
        Pick a date
        <input
          type="date"
          value={selectedDay ?? ''}
          onChange={(event) => onSelectDay(event.target.value || null)}
        />
      </label>
      <div className="day-calendar-week" aria-hidden="true">
        {WEEKDAYS.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div className="day-calendar-grid">
        {Array.from({ length: blanks }, (_, index) => (
          <span key={`blank-${index}`} />
        ))}
        {Array.from({ length: count }, (_, index) => {
          const day = index + 1;
          const key = `${cursor.year}-${String(cursor.month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const hasItems = marked.has(key);
          return (
            <button
              key={key}
              type="button"
              className={`day-calendar-day ${selectedDay === key ? 'selected' : ''} ${hasItems ? 'marked' : ''}`}
              aria-pressed={selectedDay === key}
              aria-label={`${formatDayLabel(key)}${hasItems ? ', has saved items' : ''}`}
              onClick={() => onSelectDay(selectedDay === key ? null : key)}
            >
              {day}
            </button>
          );
        })}
      </div>
      <div className="day-calendar-actions">
        <button type="button" className="btn btn-sm" onClick={() => onSelectDay(todayKey())}>
          Today
        </button>
        <button type="button" className="btn btn-sm" onClick={() => onSelectDay(null)}>
          Show every day
        </button>
      </div>
      <p className="achievements-copy">
        {selectedDay ? `I am showing only ${formatDayLabel(selectedDay)}.` : 'I am showing every saved day. Pick a date to see only that day.'}
      </p>
    </section>
  );
}
