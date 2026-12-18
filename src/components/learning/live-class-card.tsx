'use client';

import Link from 'next/link';
import { CalendarClock, Clock, Video } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { LiveScheduleSession, LiveSessionState } from '@/types/learning';

export const LIVE_STATE_META: Record<LiveSessionState, { label: string; cls: string; dot: string }> = {
  scheduled: { label: 'Upcoming', cls: 'bg-sky-500/10 text-sky-700 dark:text-sky-300', dot: 'bg-sky-500' },
  preparing: { label: 'Preparing', cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-300', dot: 'bg-amber-500' },
  joinable: { label: 'Ready to join', cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300', dot: 'bg-emerald-500' },
  live: { label: 'Live now', cls: 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300', dot: 'bg-emerald-500' },
  ended: { label: 'Ended', cls: 'bg-surface-2 text-ink-subtle ring-1 ring-line', dot: 'bg-ink-subtle' },
  cancelled: { label: 'Cancelled', cls: 'bg-red-500/10 text-red-600 dark:text-red-400', dot: 'bg-red-500' },
  failed: { label: 'Unavailable', cls: 'bg-red-500/10 text-red-600 dark:text-red-400', dot: 'bg-red-500' },
};

export function formatSessionTime(iso: string, timeZone: string) {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(iso));
  } catch {
    return new Date(iso).toLocaleString();
  }
}

export function isJoinableNow(s: LiveScheduleSession): boolean {
  return s.canJoin && Boolean(s.joinUrl) && (s.state === 'live' || s.state === 'joinable');
}

/**
 * Premium live-class row/card. Join only when backend authorizes (canJoin + joinUrl).
 */
export function LiveClassCard({ session, compact = false }: { session: LiveScheduleSession; compact?: boolean }) {
  const meta = LIVE_STATE_META[session.state] ?? LIVE_STATE_META.scheduled;
  const joinable = isJoinableNow(session);

  return (
    <div
      className={cn(
        'group rounded-2xl border border-line bg-surface shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-pop',
        compact ? 'p-4' : 'p-5'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3.5">
          <span
            className={cn(
              'flex shrink-0 items-center justify-center rounded-xl',
              compact ? 'size-10' : 'size-12',
              session.state === 'live' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-powder text-primary'
            )}
          >
            <Video className={compact ? 'size-4.5' : 'size-5'} aria-hidden />
          </span>
          <div className="min-w-0">
            <p className={cn('font-semibold text-ink', compact ? 'text-sm' : 'text-base')}>
              {session.dayNumber && !/^day\b/i.test(session.title) ? (
                <span className="mr-1.5 text-xs font-bold uppercase tracking-wide text-primary">
                  Day {String(session.dayNumber).padStart(2, '0')}
                </span>
              ) : null}
              {session.title}
            </p>
            <p className="mt-0.5 truncate text-xs text-ink-subtle">{session.courseTitle}</p>
          </div>
        </div>
        <span className={cn('inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold', meta.cls)}>
          <span className={cn('size-1.5 rounded-full', meta.dot, session.state === 'live' ? 'animate-pulse' : '')} aria-hidden />
          {meta.label}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <CalendarClock className="size-3.5" aria-hidden />
          {formatSessionTime(session.startsAt, session.timezone)}
        </span>
        {session.durationMinutes ? (
          <span className="inline-flex items-center gap-1.5">
            <Clock className="size-3.5" aria-hidden />
            {session.durationMinutes} min
          </span>
        ) : null}
        {session.recordingStatus === 'available' ? (
          <span className="font-semibold text-emerald-600 dark:text-emerald-400">Recording available</span>
        ) : session.recordingStatus === 'processing' ? (
          <span className="text-ink-subtle">Recording processing</span>
        ) : null}
      </div>

      <div className="mt-4 flex items-center gap-2 border-t border-line pt-3.5">
        {joinable ? (
          <a
            href={session.joinUrl ?? undefined}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold text-white transition-all hover:-translate-y-0.5',
              session.state === 'live' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-primary hover:bg-primary-hover'
            )}
          >
            <Video className="size-3.5" aria-hidden />
            {session.state === 'live' ? 'Join live class' : 'Join session'}
          </a>
        ) : null}
        <Link
          href={`/my-courses/${session.courseId}`}
          className="inline-flex items-center rounded-lg border border-line px-3.5 py-2 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink"
        >
          Open course
        </Link>
      </div>
    </div>
  );
}
