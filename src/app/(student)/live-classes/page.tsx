'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { CalendarDays, Radio } from 'lucide-react';
import { LiveClassCard } from '@/components/learning/live-class-card';
import { FadeIn, Stagger, StaggerItem } from '@/components/motion/motion';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState, ErrorState, Skeleton } from '@/components/commerce/state-views';
import { useLiveSchedule } from '@/hooks/learning/use-learning';
import { useAuth } from '@/providers/auth-provider';
import { cn } from '@/lib/cn';
import type { LiveScheduleSession } from '@/types/learning';

type Tab = 'upcoming' | 'today' | 'completed';

const TABS: { key: Tab; label: string }[] = [
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'today', label: 'Today' },
  { key: 'completed', label: 'Completed' },
];

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export default function LiveClassesPage() {
  const { status } = useAuth();
  const authed = status === 'authenticated';
  const [tab, setTab] = useState<Tab>('upcoming');
  const [now] = useState(() => Date.now());

  // Wide window: past month → next 90 days covers upcoming, today and recent completed.
  const range = useMemo(
    () => ({
      from: new Date(now - 30 * 24 * 3600 * 1000).toISOString(),
      to: new Date(now + 90 * 24 * 3600 * 1000).toISOString(),
    }),
    [now]
  );
  const query = useLiveSchedule(range, authed);

  const grouped = useMemo(() => {
    const sessions = query.data ?? [];
    const today = new Date(now);
    const upcoming: LiveScheduleSession[] = [];
    const todayList: LiveScheduleSession[] = [];
    const completed: LiveScheduleSession[] = [];
    for (const s of sessions) {
      const start = new Date(s.startsAt);
      const ended = s.state === 'ended' || s.state === 'cancelled' || s.state === 'failed';
      if (ended) completed.push(s);
      else if (sameDay(start, today)) todayList.push(s);
      else if (start.getTime() >= now - 2 * 3600 * 1000) upcoming.push(s);
      else completed.push(s); // past but not marked ended — treat as completed list
    }
    const byStart = (a: LiveScheduleSession, b: LiveScheduleSession) =>
      new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime();
    upcoming.sort(byStart);
    todayList.sort(byStart);
    completed.sort((a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime());
    return { upcoming, today: todayList, completed };
  }, [query.data, now]);

  const list = grouped[tab];

  return (
    <div className="mx-auto max-w-5xl">
      <FadeIn>
        <PageHeader
          title="Live Classes"
          description="Your scheduled live sessions across all enrolled courses. Join when your class is live."
        />
      </FadeIn>

      {/* Tabs */}
      <FadeIn delay={0.05}>
        <div className="mb-6 inline-flex rounded-xl border border-line bg-surface p-1 shadow-card">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={cn(
                'rounded-lg px-4 py-2 text-sm font-semibold transition-all',
                tab === t.key ? 'bg-primary text-primary-fg shadow-sm' : 'text-ink-muted hover:text-ink'
              )}
            >
              {t.label}
              <span className={cn('ml-1.5 text-xs', tab === t.key ? 'text-primary-fg/80' : 'text-ink-subtle')}>
                {grouped[t.key].length}
              </span>
            </button>
          ))}
        </div>
      </FadeIn>

      {query.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-44 rounded-2xl" />
          ))}
        </div>
      ) : query.isError ? (
        <ErrorState
          title="Could not load live classes"
          description="Please try again in a moment."
          onRetry={() => query.refetch()}
          retrying={query.isFetching}
        />
      ) : list.length === 0 ? (
        <EmptyState
          icon={<Radio className="size-6" aria-hidden />}
          title={tab === 'upcoming' ? 'No upcoming live classes' : tab === 'today' ? 'No classes today' : 'No completed classes yet'}
          description={
            tab === 'upcoming'
              ? 'Live sessions from your enrolled courses will appear here once scheduled.'
              : 'Completed live sessions will appear here after they end.'
          }
          action={
            <Link
              href="/my-courses"
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-fg hover:bg-primary-hover"
            >
              My courses
            </Link>
          }
        />
      ) : (
        <Stagger className="grid gap-4 sm:grid-cols-2">
          {list.map((s) => (
            <StaggerItem key={s.id}>
              <LiveClassCard session={s} />
            </StaggerItem>
          ))}
        </Stagger>
      )}

      {tab === 'completed' && list.length > 0 ? (
        <FadeIn delay={0.1} className="mt-6 flex items-center gap-2 rounded-xl border border-line bg-surface-2/60 px-4 py-3 text-xs text-ink-muted">
          <CalendarDays className="size-4 shrink-0 text-primary" aria-hidden />
          Recordings appear on each course lesson once processing completes — no attendance is required to watch them.
        </FadeIn>
      ) : null}
    </div>
  );
}
