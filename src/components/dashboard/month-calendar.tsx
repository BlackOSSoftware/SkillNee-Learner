'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Video, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { LiveScheduleSession, LiveSessionState } from '@/types/learning';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Calendar date of an instant expressed in the session's own timezone. */
function sessionDateKey(iso: string, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(iso));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function formatTime(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(iso));
}

function formatDateLong(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso));
}

const STATE_LABEL: Record<LiveSessionState, string> = {
  scheduled: 'Scheduled',
  preparing: 'Preparing',
  joinable: 'Ready to join',
  live: 'Live now',
  ended: 'Completed',
  cancelled: 'Cancelled',
  failed: 'Unavailable',
};

const STATE_DOT: Record<LiveSessionState, string> = {
  scheduled: 'bg-sky-500',
  preparing: 'bg-amber-500',
  joinable: 'bg-emerald-500',
  live: 'bg-emerald-500 animate-pulse',
  ended: 'bg-ink-subtle/40',
  cancelled: 'bg-red-500',
  failed: 'bg-red-500',
};

export interface MonthCalendarProps {
  /** YYYY-MM-DD strings for assignment due dates (existing behavior). */
  markedDates?: string[];
  /** Live sessions from GET /learning/schedule for the visible range. */
  liveSessions?: LiveScheduleSession[];
  /** Called when the visible month changes — parent refetches that range. */
  onRangeChange?: (fromIso: string, toIso: string) => void;
}

/**
 * Compact working month calendar. Highlights today, marks assignment due dates
 * (amber dots) and scheduled live classes (state-colored dots with hover
 * tooltip and a click-through detail panel).
 */
export function MonthCalendar({ markedDates = [], liveSessions = [], onRangeChange }: MonthCalendarProps) {
  const today = new Date();
  const [view, setView] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [hoverKey, setHoverKey] = useState<string | null>(null);

  const year = view.getFullYear();
  const month = view.getMonth();

  // Notify parent of the visible range so it can fetch the right sessions.
  useEffect(() => {
    if (!onRangeChange) return;
    const from = new Date(year, month, 1);
    const to = new Date(year, month + 1, 0, 23, 59, 59, 999);
    onRangeChange(from.toISOString(), to.toISOString());
  }, [year, month, onRangeChange]);

  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrev = new Date(year, month, 0).getDate();

  const cells: { date: Date; inMonth: boolean }[] = [];
  for (let i = firstWeekday - 1; i >= 0; i--) {
    cells.push({ date: new Date(year, month - 1, daysInPrev - i), inMonth: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ date: new Date(year, month, d), inMonth: true });
  }
  while (cells.length % 7 !== 0) {
    const next = cells.length - firstWeekday - daysInMonth + 1;
    cells.push({ date: new Date(year, month + 1, next), inMonth: false });
  }

  const marked = new Set(markedDates);

  // Group live sessions by their scheduled calendar date (session timezone).
  const sessionsByDate = useMemo(() => {
    const map = new Map<string, LiveScheduleSession[]>();
    for (const s of liveSessions) {
      const key = sessionDateKey(s.startsAt, s.timezone || 'Asia/Kolkata');
      const list = map.get(key);
      if (list) list.push(s);
      else map.set(key, [s]);
    }
    for (const list of map.values()) {
      list.sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
    }
    return map;
  }, [liveSessions]);

  const go = (delta: number) => {
    setView(new Date(year, month + delta, 1));
    setSelectedKey(null);
  };
  const isCurrentMonth = year === today.getFullYear() && month === today.getMonth();

  const hoverSessions = hoverKey ? sessionsByDate.get(hoverKey) ?? [] : [];
  const selectedSessions = selectedKey ? sessionsByDate.get(selectedKey) ?? [] : [];

  return (
    <div className="select-none">
      {/* Header */}
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-semibold text-ink">
          {MONTHS[month]} <span className="font-medium text-ink-subtle">{year}</span>
        </p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous month"
            className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next month"
            className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <ChevronRight className="size-4" aria-hidden />
          </button>
          {!isCurrentMonth ? (
            <button
              type="button"
              onClick={() => {
                setView(new Date(today.getFullYear(), today.getMonth(), 1));
                setSelectedKey(null);
              }}
              className="ml-1 rounded-lg px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/10"
            >
              Today
            </button>
          ) : null}
        </div>
      </div>

      {/* Weekday labels */}
      <div className="mb-1 grid grid-cols-7 gap-1">
        {WEEKDAYS.map((d) => (
          <span key={d} className="py-1 text-center text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
            {d}
          </span>
        ))}
      </div>

      {/* Day grid */}
      <div className="relative grid grid-cols-7 gap-1">
        {cells.map(({ date, inMonth }, i) => {
          const isToday = sameDay(date, today);
          const key = dateKey(date);
          const hasMark = marked.has(key);
          const daySessions = sessionsByDate.get(key) ?? [];
          const hasLive = daySessions.length > 0;
          const isSelected = selectedKey === key;
          return (
            <button
              key={i}
              type="button"
              disabled={!inMonth}
              onClick={() => {
                if (!inMonth) return;
                setSelectedKey(isSelected ? null : key);
              }}
              onMouseEnter={() => hasLive && setHoverKey(key)}
              onMouseLeave={() => setHoverKey((k) => (k === key ? null : k))}
              onFocus={() => hasLive && setHoverKey(key)}
              onBlur={() => setHoverKey((k) => (k === key ? null : k))}
              aria-label={
                hasLive
                  ? `${date.toDateString()}: ${daySessions.length} live class${daySessions.length === 1 ? '' : 'es'}`
                  : date.toDateString()
              }
              className={cn(
                'relative flex h-8 items-center justify-center rounded-lg text-xs transition-colors',
                inMonth ? 'text-ink' : 'text-ink-subtle/50',
                isToday && 'bg-primary font-bold text-primary-fg',
                !isToday && inMonth && 'hover:bg-surface-2',
                isSelected && !isToday && 'ring-2 ring-primary/50 bg-primary/10',
                hasLive && inMonth && 'cursor-pointer'
              )}
            >
              {date.getDate()}
              {hasMark && !isToday ? (
                <span className="absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full bg-amber-500" aria-label="Has due date" />
              ) : null}
              {hasLive && !isToday ? (
                <span className="absolute bottom-1 right-1 flex items-center gap-px" aria-hidden>
                  {daySessions.slice(0, 3).map((s, idx) => (
                    <span key={idx} className={cn('size-1 rounded-full', STATE_DOT[s.state] ?? 'bg-sky-500')} />
                  ))}
                  {daySessions.length > 3 ? (
                    <span className="text-[8px] font-bold leading-none text-sky-600">+{daySessions.length - 3}</span>
                  ) : null}
                </span>
              ) : null}
            </button>
          );
        })}

        {/* Hover tooltip (desktop) */}
        {hoverKey && hoverSessions.length > 0 && !selectedKey ? (
          <div
            role="tooltip"
            className="pointer-events-none absolute left-1/2 top-full z-20 mt-1 w-56 -translate-x-1/2 rounded-xl border border-line bg-surface p-3 shadow-lg"
          >
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">
              {formatDateLong(hoverSessions[0].startsAt, hoverSessions[0].timezone)}
            </p>
            <ul className="space-y-1.5">
              {hoverSessions.slice(0, 4).map((s) => (
                <li key={s.id} className="text-xs">
                  <span className="flex items-center gap-1.5 font-medium text-ink">
                    <Video className="size-3 shrink-0 text-sky-500" aria-hidden />
                    <span className="truncate">
                      {s.dayNumber && !/^day\b/i.test(s.title) ? `Day ${String(s.dayNumber).padStart(2, '0')} · ` : ''}
                      {s.title}
                    </span>
                  </span>
                  <span className="mt-0.5 block pl-4.5 text-[11px] text-ink-subtle">
                    {formatTime(s.startsAt, s.timezone)}
                    {s.endsAt ? ` – ${formatTime(s.endsAt, s.timezone)}` : ''} · {STATE_LABEL[s.state]}
                  </span>
                </li>
              ))}
              {hoverSessions.length > 4 ? (
                <li className="pl-4.5 text-[11px] text-ink-subtle">+{hoverSessions.length - 4} more</li>
              ) : null}
            </ul>
          </div>
        ) : null}
      </div>

      {/* Selected date detail panel */}
      {selectedKey && selectedSessions.length > 0 ? (
        <div className="mt-3 rounded-xl border border-line bg-surface-2/50 p-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold text-ink">
              {formatDateLong(selectedSessions[0].startsAt, selectedSessions[0].timezone)}
            </p>
            <button
              type="button"
              onClick={() => setSelectedKey(null)}
              aria-label="Close session details"
              className="rounded-md p-1 text-ink-subtle transition-colors hover:bg-surface-2 hover:text-ink"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </div>
          <ul className="space-y-2">
            {selectedSessions.map((s) => (
              <li key={s.id} className="rounded-lg border border-line bg-surface p-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-ink">
                      {s.dayNumber && !/^day\b/i.test(s.title) ? `Day ${String(s.dayNumber).padStart(2, '0')} · ` : ''}
                      {s.title}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-ink-subtle">{s.courseTitle}</p>
                  </div>
                  <span
                    className={cn(
                      'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold',
                      s.state === 'live' || s.state === 'joinable'
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        : s.state === 'ended'
                          ? 'bg-surface-2 text-ink-subtle'
                          : s.state === 'cancelled' || s.state === 'failed'
                            ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                            : 'bg-sky-500/10 text-sky-600 dark:text-sky-400'
                    )}
                  >
                    {STATE_LABEL[s.state]}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-ink-muted">
                  {formatTime(s.startsAt, s.timezone)}
                  {s.endsAt ? ` – ${formatTime(s.endsAt, s.timezone)}` : ''}
                  {s.timezone ? ` (${s.timezone})` : ''}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  {s.canJoin && s.joinUrl ? (
                    <a
                      href={s.joinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-fg transition-colors hover:bg-primary-hover"
                    >
                      <Video className="size-3" aria-hidden />
                      Join Class
                    </a>
                  ) : null}
                  <Link
                    href={`/my-courses/${s.courseId}`}
                    className="inline-flex items-center rounded-lg border border-line px-2.5 py-1 text-[11px] font-semibold text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink"
                  >
                    Open course
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-subtle">
        {markedDates.length > 0 ? (
          <span className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-amber-500" aria-hidden />
            Assignment due
          </span>
        ) : null}
        {liveSessions.length > 0 ? (
          <span className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-sky-500" aria-hidden />
            Live class
          </span>
        ) : null}
      </div>
    </div>
  );
}
