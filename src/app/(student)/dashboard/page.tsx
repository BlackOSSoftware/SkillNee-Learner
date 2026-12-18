'use client';

import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Clock,
  Flame,
  GraduationCap,
  History,
  PlayCircle,
  Radio,
  Sparkles,
} from 'lucide-react';
import { MonthCalendar } from '@/components/dashboard/month-calendar';
import { LiveClassCard } from '@/components/learning/live-class-card';
import { FadeIn } from '@/components/motion/motion';
import { Skeleton } from '@/components/commerce/state-views';
import { useMyCourses, useStudentDashboard } from '@/hooks/enrollment/use-enrollment';
import { useLiveSchedule } from '@/hooks/learning/use-learning';
import { useAuth } from '@/providers/auth-provider';
import { cn } from '@/lib/cn';
import type { MyCourse } from '@/types/enrollment';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function todayLabel(): string {
  return new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

function initials(user: { firstName?: string; lastName?: string; email?: string } | null): string {
  if (!user) return 'S';
  const a = user.firstName?.[0] ?? '';
  const b = user.lastName?.[0] ?? user.email?.[0] ?? '';
  return (a + b).toUpperCase() || 'S';
}

function timeAgo(iso?: string | null): string {
  if (!iso) return '';
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const diff = Date.now() - t;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/* ---------- Progress ring ---------- */
function ProgressRing({ value, size = 44 }: { value: number; size?: number }) {
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.min(100, Math.max(0, value));
  return (
    <svg width={size} height={size} className="-rotate-90" aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={5} className="stroke-surface-2" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        strokeWidth={5}
        strokeLinecap="round"
        className="stroke-primary transition-all duration-700"
        strokeDasharray={c}
        strokeDashoffset={c - (c * pct) / 100}
      />
    </svg>
  );
}

/* ---------- Stat card ---------- */
function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  href,
  accent,
}: {
  label: string;
  value: number | string;
  sub?: string;
  icon: typeof BookOpen;
  href: string;
  accent: string;
}) {
  return (
    <Link
      href={href}
      className="group relative overflow-hidden rounded-2xl border border-line bg-surface p-5 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-pop"
    >
      <div className={cn('absolute -right-8 -top-8 size-28 rounded-full opacity-[0.08] blur-2xl transition-opacity group-hover:opacity-[0.16]', accent)} aria-hidden />
      <div className="relative flex items-start justify-between">
        <span className={cn('flex size-10 items-center justify-center rounded-xl text-white shadow-sm', accent)}>
          <Icon className="size-4.5" aria-hidden />
        </span>
        <ArrowRight className="size-4 text-ink-subtle transition-all group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden />
      </div>
      <p className="relative mt-4 text-[26px] font-bold leading-none tracking-tight text-ink">{value}</p>
      <p className="relative mt-1.5 text-sm font-medium text-ink-muted">{label}</p>
      {sub ? <p className="relative mt-0.5 text-xs text-ink-subtle">{sub}</p> : null}
    </Link>
  );
}

/* ---------- Course thumb ---------- */
function CourseThumb({ course }: { course: MyCourse['course'] }) {
  const url = course.thumbnail?.secureUrl || course.thumbnail?.url;
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={url} alt="" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
    );
  }
  return (
    <span className="flex size-full items-center justify-center bg-linear-to-br from-primary/20 to-powder text-primary">
      <GraduationCap className="size-7" aria-hidden />
    </span>
  );
}

/* ---------- Section header ---------- */
function SectionHeader({ title, href, linkLabel = 'View all' }: { title: string; href: string; linkLabel?: string }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <h3 className="text-base font-semibold tracking-tight text-ink">{title}</h3>
      <Link href={href} className="group inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
        {linkLabel}
        <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </div>
  );
}

function coursePct(c: MyCourse): number {
  return Math.round(c.progressPercentage || 0);
}

function isInProgress(c: MyCourse): boolean {
  return c.courseCompletionStatus === 'in_progress' || (coursePct(c) > 0 && coursePct(c) < 100);
}

function isCompleted(c: MyCourse): boolean {
  return c.courseCompletionStatus === 'completed' || coursePct(c) >= 100;
}

export default function DashboardPage() {
  const { user, status } = useAuth();
  const [now] = useState(() => Date.now());
  const authed = status === 'authenticated';
  const dashboardQuery = useStudentDashboard(authed);
  const allCoursesQuery = useMyCourses('all', authed);
  const [scheduleRange, setScheduleRange] = useState<{ from?: string; to?: string }>({});
  const scheduleQuery = useLiveSchedule(scheduleRange, authed);
  // Stable callback — MonthCalendar's effect depends on it.
  const handleScheduleRangeChange = useCallback((from: string, to: string) => {
    setScheduleRange((prev) => (prev.from === from && prev.to === to ? prev : { from, to }));
  }, []);

  const upcomingLiveRange = useMemo(
    () => ({
      from: new Date(now - 60 * 60 * 1000).toISOString(),
      to: new Date(now + 30 * 24 * 3600 * 1000).toISOString(),
    }),
    [now]
  );
  const upcomingLiveQuery = useLiveSchedule(upcomingLiveRange, authed);

  const [courseTab, setCourseTab] = useState<'all' | 'in_progress' | 'completed'>('all');

  const firstName = user?.firstName ?? '';
  const dashboard = dashboardQuery.data;
  const totals = dashboard?.totals;
  const allCourses = useMemo(() => allCoursesQuery.data?.courses ?? [], [allCoursesQuery.data?.courses]);
  const upcoming = dashboard?.upcomingAssignments ?? [];
  const pendingQuizzes = dashboard?.pendingRequiredQuizzes ?? 0;
  const pendingEvals = dashboard?.pendingAssignmentEvaluations ?? 0;
  const markedDates = upcoming
    .map((a) => a.dueDate)
    .filter((d): d is string => Boolean(d))
    .map((d) => new Date(d).toISOString().slice(0, 10));

  const inProgressCourses = allCourses.filter(isInProgress);
  const completedCourses = allCourses.filter(isCompleted);

  const overallProgress = useMemo(() => {
    const withProgress = allCourses.filter((c) => (c.totalRequiredLessons ?? 0) > 0);
    if (!withProgress.length) return 0;
    return Math.round(withProgress.reduce((acc, c) => acc + coursePct(c), 0) / withProgress.length);
  }, [allCourses]);

  const continueCourse = useMemo(() => {
    const candidates = inProgressCourses.length ? inProgressCourses : allCourses;
    if (!candidates.length) return null;
    return [...candidates].sort((a, b) => {
      const ta = a.lastAccessedAt ? new Date(a.lastAccessedAt).getTime() : 0;
      const tb = b.lastAccessedAt ? new Date(b.lastAccessedAt).getTime() : 0;
      return tb - ta;
    })[0];
  }, [inProgressCourses, allCourses]);

  const visibleCourses = useMemo(() => {
    if (courseTab === 'in_progress') return inProgressCourses;
    if (courseTab === 'completed') return completedCourses;
    return allCourses;
  }, [courseTab, inProgressCourses, completedCourses, allCourses]);

  const upcomingSessions = useMemo(
    () =>
      (upcomingLiveQuery.data ?? [])
        .filter((s) => s.state !== 'ended' && s.state !== 'cancelled' && s.state !== 'failed')
        .slice(0, 3),
    [upcomingLiveQuery.data]
  );

  const recentActivity = useMemo(() => {
    const courseTitle = new Map(allCourses.map((c) => [c.course.id, c.course.title]));
    const items: { key: string; kind: 'lesson' | 'course'; title: string; courseTitle?: string; at?: string | null; href: string }[] = [];
    for (const l of dashboard?.recentlyCompletedLessons ?? []) {
      items.push({
        key: `lesson-${l.lessonId}`,
        kind: 'lesson',
        title: 'Completed a lesson',
        courseTitle: courseTitle.get(l.courseId) ?? 'a course',
        at: l.completedAt,
        href: `/my-courses/${l.courseId}`,
      });
    }
    for (const c of dashboard?.recentlyAccessedCourses ?? []) {
      items.push({
        key: `course-${c.enrollmentId}`,
        kind: 'course',
        title: 'Continued learning',
        courseTitle: c.title,
        at: c.lastAccessedAt,
        href: c.courseId ? `/my-courses/${c.courseId}` : '/my-courses',
      });
    }
    return items.sort((a, b) => new Date(b.at ?? 0).getTime() - new Date(a.at ?? 0).getTime()).slice(0, 6);
  }, [dashboard, allCourses]);

  return (
    <div className="mx-auto max-w-6xl">
      {/* ===== A. Welcome — deep navy editorial hero ===== */}
      <FadeIn>
        <div className="relative mb-6 overflow-hidden rounded-3xl border border-navy bg-navy shadow-card">
          {/* subtle powder-blue glow, top-right only */}
          <div className="absolute -right-24 -top-28 size-80 rounded-full bg-primary/30 blur-3xl" aria-hidden />
          <div className="absolute -bottom-32 left-1/3 size-72 rounded-full bg-powder/10 blur-3xl" aria-hidden />
          <div
            className="absolute inset-0 opacity-[0.05]"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,.7) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.7) 1px, transparent 1px)',
              backgroundSize: '40px 40px',
            }}
            aria-hidden
          />

          <div className="relative flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-powder">
                <Sparkles className="size-4" aria-hidden />
                <span className="text-xs font-semibold uppercase tracking-[0.16em]">{todayLabel()}</span>
              </div>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-[32px] sm:leading-tight">
                {greeting()}
                {firstName ? `, ${firstName}` : ''}
              </h2>
              <p className="mt-2 max-w-lg text-sm leading-6 text-white/70">
                {totals && totals.enrolledCourses > 0
                  ? `${totals.inProgressCourses} course${totals.inProgressCourses === 1 ? '' : 's'} in progress · ${totals.completedCourses} completed. Small steps, every day.`
                  : 'Your learning journey starts here. Explore the catalog and enroll in your first course.'}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  href="/courses"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-navy shadow-lg transition-all hover:-translate-y-0.5 hover:shadow-xl"
                >
                  <BookOpen className="size-4" aria-hidden />
                  Browse courses
                </Link>
                <Link
                  href="/live-classes"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition-all hover:bg-white/20"
                >
                  <Radio className="size-4" aria-hidden />
                  Live classes
                </Link>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-4 sm:flex-col sm:items-end">
              <div className="flex size-16 items-center justify-center rounded-2xl bg-white/10 text-xl font-bold text-white ring-1 ring-white/25 backdrop-blur">
                {initials(user)}
              </div>
              {totals ? (
                <div className="flex gap-5 rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/20 backdrop-blur sm:text-right">
                  <div>
                    <p className="text-xl font-bold text-white">{totals.enrolledCourses}</p>
                    <p className="text-[11px] font-medium uppercase tracking-wide text-white/70">Enrolled</p>
                  </div>
                  <div className="w-px bg-white/20" aria-hidden />
                  <div>
                    <p className="text-xl font-bold text-white">{totals.completedCourses}</p>
                    <p className="text-[11px] font-medium uppercase tracking-wide text-white/70">Done</p>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </FadeIn>

      {/* ===== B. Learning statistics ===== */}
      {dashboardQuery.isPending ? (
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
      ) : totals ? (
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            label="Enrolled courses"
            value={totals.enrolledCourses}
            sub="total enrollments"
            icon={BookOpen}
            href="/my-courses"
            accent="bg-primary"
          />
          <StatCard
            label="In progress"
            value={totals.inProgressCourses}
            sub="actively learning"
            icon={PlayCircle}
            href="/my-courses"
            accent="bg-sky-600"
          />
          <StatCard
            label="Completed"
            value={totals.completedCourses}
            sub="courses finished"
            icon={CheckCircle2}
            href="/my-courses"
            accent="bg-emerald-600"
          />
          <StatCard
            label="Overall progress"
            value={`${overallProgress}%`}
            sub={`${totals.completedRequiredLessons} lessons done`}
            icon={Flame}
            href="/my-courses"
            accent="bg-amber-500"
          />
        </div>
      ) : null}

      {/* ===== Main grid ===== */}
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        {/* Left column */}
        <div className="min-w-0 space-y-6">
          {/* C. Continue learning */}
          <FadeIn delay={0.05}>
            <section>
              <SectionHeader title="Continue learning" href="/my-courses" />
              {allCoursesQuery.isPending ? (
                <Skeleton className="h-40 rounded-2xl" />
              ) : !continueCourse ? (
                <div className="relative overflow-hidden rounded-2xl border border-dashed border-line bg-surface-2/50 p-8 text-center">
                  <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-powder text-primary">
                    <GraduationCap className="size-7" aria-hidden />
                  </div>
                  <p className="mt-4 text-base font-semibold text-ink">No courses in progress yet</p>
                  <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink-muted">
                    Enroll in a course and it will appear here with your progress and next lesson.
                  </p>
                  <Link
                    href="/courses"
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-fg transition-all hover:-translate-y-0.5 hover:bg-primary-hover"
                  >
                    Explore courses
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </div>
              ) : (
                <Link
                  href={`/my-courses/${continueCourse.course.id}`}
                  className="group flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4 shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-pop sm:flex-row sm:items-center"
                >
                  <span className="relative h-36 w-full shrink-0 overflow-hidden rounded-xl sm:h-28 sm:w-44">
                    <CourseThumb course={continueCourse.course} />
                    <span className="absolute inset-0 bg-linear-to-t from-black/50 to-transparent" aria-hidden />
                    <span className="absolute bottom-2 left-2 rounded-md bg-black/50 px-1.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                      {coursePct(continueCourse)}%
                    </span>
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="flex items-start justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block text-base font-semibold text-ink transition-colors group-hover:text-primary">
                          {continueCourse.course.title}
                        </span>
                        <span className="mt-1 block text-xs capitalize text-ink-subtle">
                          {continueCourse.course.level || 'Course'}
                          {continueCourse.course.pricing?.pricingType ? ` · ${continueCourse.course.pricing.pricingType}` : ''}
                          {continueCourse.lastAccessedAt ? ` · last opened ${timeAgo(continueCourse.lastAccessedAt)}` : ''}
                        </span>
                      </span>
                      <span className="relative shrink-0">
                        <ProgressRing value={coursePct(continueCourse)} size={52} />
                      </span>
                    </span>
                    <span className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                      <span className="block h-full rounded-full bg-primary transition-all duration-700" style={{ width: `${coursePct(continueCourse)}%` }} />
                    </span>
                    <span className="mt-3 flex items-center justify-between gap-3">
                      <span className="text-xs text-ink-subtle">
                        {continueCourse.completedLessonsCount ?? 0} / {continueCourse.totalRequiredLessons ?? '—'} lessons
                      </span>
                      {continueCourse.nextIncompleteLesson?.title ? (
                        <span className="flex min-w-0 items-center gap-1.5 text-sm font-semibold text-primary">
                          <PlayCircle className="size-4 shrink-0" aria-hidden />
                          <span className="truncate">{continueCourse.nextIncompleteLesson.title}</span>
                        </span>
                      ) : (
                        <span className="text-xs text-ink-subtle">Review course</span>
                      )}
                    </span>
                    <span className="mt-4 inline-flex w-fit items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-fg transition-all group-hover:bg-primary-hover">
                      Continue learning
                      <ArrowRight className="size-4" aria-hidden />
                    </span>
                  </span>
                </Link>
              )}
            </section>
          </FadeIn>

          {/* E. My courses with tabs */}
          <FadeIn delay={0.1}>
            <section>
              <SectionHeader title="My courses" href="/my-courses" />
              <div className="mb-3 flex gap-1 rounded-xl border border-line bg-surface-2/50 p-1">
                {(
                  [
                    { key: 'all', label: `All (${allCourses.length})` },
                    { key: 'in_progress', label: `In progress (${inProgressCourses.length})` },
                    { key: 'completed', label: `Completed (${completedCourses.length})` },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setCourseTab(t.key)}
                    className={cn(
                      'flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                      courseTab === t.key ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {allCoursesQuery.isPending ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-24 rounded-2xl" />
                  ))}
                </div>
              ) : visibleCourses.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-line bg-surface-2/50 px-4 py-8 text-center text-sm text-ink-muted">
                  No courses in this view yet.
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {visibleCourses.slice(0, 6).map((enrollment) => {
                    const pct = coursePct(enrollment);
                    const done = isCompleted(enrollment);
                    return (
                      <li key={enrollment.enrollmentId}>
                        <Link
                          href={`/my-courses/${enrollment.course.id}`}
                          className="group flex items-center gap-3.5 rounded-2xl border border-line bg-surface p-3 shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-pop"
                        >
                          <span className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg">
                            <CourseThumb course={enrollment.course} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2">
                              <span className="truncate text-sm font-semibold text-ink transition-colors group-hover:text-primary">
                                {enrollment.course.title}
                              </span>
                              {done ? (
                                <span className="shrink-0 rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                                  Done
                                </span>
                              ) : null}
                            </span>
                            <span className="mt-0.5 block truncate text-xs capitalize text-ink-subtle">
                              {enrollment.course.level || 'Course'}
                              {enrollment.course.pricing?.pricingType ? ` · ${enrollment.course.pricing.pricingType}` : ''}
                            </span>
                            <span className="mt-1.5 flex items-center gap-2">
                              <span className="h-1.5 w-24 overflow-hidden rounded-full bg-surface-2">
                                <span className={cn('block h-full rounded-full', done ? 'bg-emerald-500' : 'bg-primary')} style={{ width: `${pct}%` }} />
                              </span>
                              <span className="text-[11px] font-semibold text-ink-muted">{pct}%</span>
                            </span>
                          </span>
                          <ChevronRight className="size-4 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
              {visibleCourses.length > 6 ? (
                <Link href="/my-courses" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                  View all {visibleCourses.length} courses
                  <ChevronRight className="size-4" aria-hidden />
                </Link>
              ) : null}
            </section>
          </FadeIn>
        </div>

        {/* Right rail */}
        <div className="space-y-6">
          {/* D. Upcoming live sessions */}
          <FadeIn delay={0.08}>
            <section className="rounded-2xl border border-line bg-surface p-5 shadow-card">
              <SectionHeader title="Upcoming live sessions" href="/live-classes" linkLabel="All" />
              {upcomingLiveQuery.isPending ? (
                <div className="space-y-2">
                  <Skeleton className="h-20 w-full" />
                  <Skeleton className="h-20 w-full" />
                </div>
              ) : upcomingSessions.length === 0 ? (
                <div className="rounded-xl bg-surface-2/60 px-4 py-5 text-center">
                  <Radio className="mx-auto size-6 text-ink-subtle" aria-hidden />
                  <p className="mt-2 text-sm text-ink-muted">No live sessions in the next 30 days.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {upcomingSessions.map((s) => (
                    <LiveClassCard key={s.id} session={s} compact />
                  ))}
                </div>
              )}
            </section>
          </FadeIn>

        </div>
      </div>

      {/* ===== Schedule band: Calendar + attention boxes ===== */}
      <FadeIn delay={0.14} className="mt-6">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
          {/* Calendar */}
          <section className="rounded-2xl border border-line bg-surface p-5 shadow-card">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold tracking-tight text-ink">Calendar</h3>
              <Link href="/calendar" className="text-sm font-medium text-primary hover:underline">
                Open
              </Link>
            </div>
            <MonthCalendar markedDates={markedDates} liveSessions={scheduleQuery.data ?? []} onRangeChange={handleScheduleRangeChange} />
          </section>

          {/* Three compact boxes */}
          <div className="grid gap-5 sm:grid-cols-3">
            {/* Upcoming assignments */}
            <section className="flex flex-col rounded-2xl border border-line bg-surface p-4 shadow-card">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-sm font-bold tracking-tight text-ink">
                  <CalendarClock className="size-4 text-primary" aria-hidden />
                  Upcoming assignments
                </h3>
                <Link href="/assignments" className="text-xs font-semibold text-primary hover:underline">
                  All
                </Link>
              </div>
              {dashboardQuery.isPending ? (
                <div className="space-y-2">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : upcoming.length === 0 ? (
                <p className="rounded-xl bg-surface-2/60 px-3 py-4 text-center text-xs text-ink-muted">No upcoming assignments.</p>
              ) : (
                <ul className="flex-1 space-y-1.5">
                  {upcoming.slice(0, 3).map((a) => {
                    const due = a.dueDate ? new Date(a.dueDate) : null;
                    const soon = due && due.getTime() - now < 3 * 24 * 3600 * 1000;
                    return (
                      <li key={a.id}>
                        <Link
                          href="/assignments"
                          className="group flex items-center gap-2.5 rounded-lg border border-transparent px-2 py-1.5 transition-colors hover:border-line hover:bg-surface-2/60"
                        >
                          <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-md', soon ? 'bg-amber-500/10 text-amber-600' : 'bg-powder text-primary')}>
                            <ClipboardList className="size-3.5" aria-hidden />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-xs font-semibold text-ink">{a.title}</span>
                            {due ? (
                              <span className={cn('text-[11px]', soon ? 'font-semibold text-amber-600' : 'text-ink-subtle')}>
                                Due {due.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                {soon ? ' · soon' : ''}
                              </span>
                            ) : null}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
              {pendingEvals > 0 ? (
                <p className="mt-2 rounded-lg bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                  {pendingEvals} submission{pendingEvals === 1 ? '' : 's'} awaiting evaluation
                </p>
              ) : null}
            </section>

            {/* Needs attention */}
            <section className="flex flex-col rounded-2xl border border-line bg-surface p-4 shadow-card">
              <h3 className="mb-3 text-sm font-bold tracking-tight text-ink">Needs attention</h3>
              <ul className="flex-1 space-y-1.5">
                <li>
                  <Link href="/quizzes" className="flex items-center justify-between rounded-lg px-2 py-1.5 transition-colors hover:bg-surface-2/60">
                    <span className="flex items-center gap-2 text-xs font-medium text-ink">
                      <span className="flex size-6 items-center justify-center rounded-md bg-violet-500/10 text-violet-500">
                        <CheckCircle2 className="size-3" aria-hidden />
                      </span>
                      Pending quizzes
                    </span>
                    <span className="rounded-full bg-violet-500/10 px-2 py-0.5 text-[11px] font-bold text-violet-600 dark:text-violet-400">
                      {pendingQuizzes}
                    </span>
                  </Link>
                </li>
                <li>
                  <Link href="/assignments" className="flex items-center justify-between rounded-lg px-2 py-1.5 transition-colors hover:bg-surface-2/60">
                    <span className="flex items-center gap-2 text-xs font-medium text-ink">
                      <span className="flex size-6 items-center justify-center rounded-md bg-amber-500/10 text-amber-500">
                        <ClipboardList className="size-3" aria-hidden />
                      </span>
                      Evaluations pending
                    </span>
                    <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                      {pendingEvals}
                    </span>
                  </Link>
                </li>
                <li>
                  <Link href="/certificates" className="flex items-center justify-between rounded-lg px-2 py-1.5 transition-colors hover:bg-surface-2/60">
                    <span className="flex items-center gap-2 text-xs font-medium text-ink">
                      <span className="flex size-6 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-500">
                        <CheckCircle2 className="size-3" aria-hidden />
                      </span>
                      Certificates
                    </span>
                    <ChevronRight className="size-3.5 text-ink-subtle" aria-hidden />
                  </Link>
                </li>
              </ul>
            </section>

            {/* Momentum */}
            <section className="relative flex flex-col overflow-hidden rounded-2xl border border-line bg-linear-to-br from-powder/60 via-surface to-surface p-4 shadow-card">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
                  <Flame className="size-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-ink">Keep your momentum</p>
                  <p className="mt-0.5 text-[11px] leading-4 text-ink-muted">
                    {totals && totals.completedRequiredLessons > 0
                      ? `${totals.completedRequiredLessons} lessons completed — every lesson counts.`
                      : 'Complete your first lesson to start building momentum.'}
                  </p>
                </div>
              </div>
              <Link
                href="/my-courses"
                className="mt-auto inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-bold text-ink transition-colors hover:bg-surface-2"
              >
                Continue learning
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </section>
          </div>
        </div>
      </FadeIn>

      {/* ===== F. Recent learning activity ===== */}
      <FadeIn delay={0.15} className="mt-6">
        <section className="rounded-2xl border border-line bg-surface p-5 shadow-card">
          <SectionHeader title="Recent learning activity" href="/my-courses" />
          {dashboardQuery.isPending ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : recentActivity.length === 0 ? (
            <div className="rounded-xl bg-surface-2/60 px-4 py-6 text-center">
              <History className="mx-auto size-6 text-ink-subtle" aria-hidden />
              <p className="mt-2 text-sm text-ink-muted">Your recent lessons and course activity will appear here.</p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {recentActivity.map((item) => (
                <li key={item.key}>
                  <Link href={item.href} className="group flex items-center gap-3 py-2.5 transition-colors hover:bg-surface-2/50">
                    <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg', item.kind === 'lesson' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-powder text-primary')}>
                      {item.kind === 'lesson' ? <CheckCircle2 className="size-4" aria-hidden /> : <PlayCircle className="size-4" aria-hidden />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">{item.title}</span>
                      {item.courseTitle ? <span className="block truncate text-xs text-ink-subtle">{item.courseTitle}</span> : null}
                    </span>
                    <span className="shrink-0 inline-flex items-center gap-1 text-xs text-ink-subtle">
                      <Clock className="size-3" aria-hidden />
                      {timeAgo(item.at)}
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </FadeIn>
    </div>
  );
}
