'use client';

import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { CalendarDays, ChevronLeft, ChevronRight, Clock, Video } from 'lucide-react';
import { MonthCalendar } from '@/components/dashboard/month-calendar';
import { FadeIn } from '@/components/motion/motion';
import { PageHeader } from '@/components/ui/page-header';
import { Skeleton } from '@/components/commerce/state-views';
import { useLiveSchedule } from '@/hooks/learning/use-learning';
import { useStudentDashboard } from '@/hooks/enrollment/use-enrollment';
import { useAuth } from '@/providers/auth-provider';
import { cn } from '@/lib/cn';
import { formatSessionTime, isJoinableNow, LIVE_STATE_META } from '@/components/learning/live-class-card';

export default function CalendarPage() {
  const { status } = useAuth();
  const authed = status === 'authenticated';
  const [scheduleRange, setScheduleRange] = useState<{ from?: string; to?: string }>({});
  const scheduleQuery = useLiveSchedule(scheduleRange, authed);
  const dashboardQuery = useStudentDashboard(authed);

  const handleRangeChange = useCallback((from: string, to: string) => {
    setScheduleRange((prev) => (prev.from === from && prev.to === to ? prev : { from, to }));
  }, []);

  const markedDates = useMemo(
    () =>
      (dashboardQuery.data?.upcomingAssignments ?? [])
        .map((a) => a.dueDate)
        .filter((d): d is string => Boolean(d))
        .map((d) => new Date(d).toISOString().slice(0, 10)),
    [dashboardQuery.data?.upcomingAssignments]
  );

  // Sessions for the visible month, sorted — shown in the side list.
  const monthSessions = useMemo(() => {
    const sessions = scheduleQuery.data ?? [];
    return [...sessions].sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
  }, [scheduleQuery.data]);

  return (
    <div className="mx-auto max-w-6xl">
      <FadeIn>
        <PageHeader
          title="Calendar"
          description="Live classes and assignment deadlines across your enrolled courses."
        />
      </FadeIn>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        {/* Month calendar */}
        <FadeIn delay={0.05} className="rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6">
          <MonthCalendar
            markedDates={markedDates}
            liveSessions={scheduleQuery.data ?? []}
            onRangeChange={handleRangeChange}
          />
          <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-line pt-4 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-emerald-500" aria-hidden /> Live class
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-primary" aria-hidden /> Assignment due
            </span>
            <span className="ml-auto inline-flex items-center gap-1 text-ink-subtle">
              <ChevronLeft className="size-3.5" aria-hidden />
              Use arrows to change month
              <ChevronRight className="size-3.5" aria-hidden />
            </span>
          </div>
        </FadeIn>

        {/* Sessions list for visible range */}
        <FadeIn delay={0.1} className="rounded-2xl border border-line bg-surface p-5 shadow-card">
          <h3 className="mb-4 flex items-center gap-2 text-base font-semibold tracking-tight text-ink">
            <CalendarDays className="size-4.5 text-primary" aria-hidden />
            Sessions in view
          </h3>
          {scheduleQuery.isPending ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : monthSessions.length === 0 ? (
            <div className="rounded-xl bg-surface-2/60 px-4 py-8 text-center">
              <CalendarDays className="mx-auto size-7 text-ink-subtle" aria-hidden />
              <p className="mt-2 text-sm text-ink-muted">No live sessions in this period.</p>
            </div>
          ) : (
            <ul className="max-h-[560px] space-y-2 overflow-y-auto pr-1 sidebar-scroll">
              {monthSessions.map((s) => {
                const meta = LIVE_STATE_META[s.state] ?? LIVE_STATE_META.scheduled;
                return (
                  <li key={s.id} className="rounded-xl border border-line bg-surface-2/40 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">
                          {s.dayNumber && !/^day\b/i.test(s.title) ? `Day ${String(s.dayNumber).padStart(2, '0')} · ` : ''}
                          {s.title}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-ink-subtle">{s.courseTitle}</p>
                      </div>
                      <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold', meta.cls)}>
                        {meta.label}
                      </span>
                    </div>
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-muted">
                      <Clock className="size-3.5 shrink-0" aria-hidden />
                      {formatSessionTime(s.startsAt, s.timezone)}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      {isJoinableNow(s) ? (
                        <a
                          href={s.joinUrl ?? undefined}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                        >
                          <Video className="size-3" aria-hidden />
                          Join
                        </a>
                      ) : null}
                      <Link
                        href={`/my-courses/${s.courseId}`}
                        className="inline-flex items-center rounded-lg border border-line px-2.5 py-1 text-[11px] font-semibold text-ink-muted hover:bg-surface-2 hover:text-ink"
                      >
                        Course
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </FadeIn>
      </div>
    </div>
  );
}
