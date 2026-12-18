'use client';

import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  FileText,
  Loader2,
  Lock,
  PlayCircle,
  Radio,
  Video,
} from 'lucide-react';
import { LessonAttachments } from './lesson-attachments';
import { LessonPlayer } from './lesson-player';
import { Skeleton } from '@/components/commerce/state-views';
import { useLearningLesson, useLiveSession, useRecordingPlayback } from '@/hooks/learning/use-learning';
import { cn } from '@/lib/cn';
import type { LessonCompletionStatus, LessonLiveSession, LiveSessionState } from '@/types/learning';

function formatDateTime(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

interface LessonPanelProps {
  lessonId: string;
  completionStatus?: LessonCompletionStatus;
  onComplete: (lessonId: string) => void;
  completing: boolean;
  onPrev?: () => void;
  onNext?: () => void;
  hasPrev: boolean;
  hasNext: boolean;
}

export function LessonPanel({
  lessonId,
  completionStatus,
  onComplete,
  completing,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
}: LessonPanelProps) {
  const lessonQuery = useLearningLesson(lessonId);
  const lesson = lessonQuery.data;
  // Live lessons need the join-authorized session state to gate completion.
  // Same query key as LiveSessionCard — React Query dedupes the fetch.
  const liveQuery = useLiveSession(lesson?.type === 'live' ? lessonId : null);
  // Captured once per mount — the live-session query polls and re-renders us
  // when state changes, so the fallback timestamp check stays fresh enough.
  const [now] = useState(() => Date.now());

  const isCompleted = completionStatus === 'completed';

  const liveSession = lesson?.content?.liveSession;
  const resourceContent = lesson?.content?.resourceContent;

  const sanitizedHtml = useMemo(() => {
    // Backend lesson HTML is authored by instructors; render as-is in a sandboxed-ish container.
    return lesson?.content?.textContent?.body ?? '';
  }, [lesson?.content?.textContent?.body]);

  if (lessonQuery.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="aspect-video w-full rounded-2xl" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (lessonQuery.isError || !lesson) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-line bg-surface p-10 text-center">
        <Lock className="size-8 text-ink-subtle" aria-hidden />
        <p className="mt-3 text-sm font-semibold text-ink">Lesson unavailable</p>
        <p className="mt-1 text-xs text-ink-muted">
          This lesson may be locked, scheduled, or your enrollment may have expired.
        </p>
      </div>
    );
  }

  const isVideo = lesson.type === 'video';
  const isText = lesson.type === 'text';
  const isLive = lesson.type === 'live';
  const isResource = lesson.type === 'resource';

  // Live lessons can only be completed after the session has officially ended
  // (or was cancelled/failed by an admin). Attendance is never required.
  // Source of truth: backend live-session state; fallback to endsAt timestamp.
  const liveState = liveQuery.data?.state;
  const liveEndsAt = liveQuery.data?.endsAt ?? liveSession?.endsAt;
  const liveCompletionAllowed = !isLive
    ? true
    : liveState
      ? ['ended', 'cancelled', 'failed'].includes(liveState)
      : liveEndsAt
        ? new Date(liveEndsAt).getTime() <= now
        : false;
  const liveStatusLabel =
    liveState === 'live' || liveState === 'joinable'
      ? 'Live session in progress'
      : liveState === 'scheduled' || liveState === 'preparing'
        ? 'Upcoming live session'
        : null;

  return (
    <article className="min-w-0">
      {/* Header */}
      <header className="mb-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
          <span className="rounded-md bg-surface-2 px-2 py-0.5 font-semibold uppercase tracking-wide">
            {lesson.type}
          </span>
          {lesson.isPreview ? (
            <span className="rounded-md bg-primary/10 px-2 py-0.5 font-semibold text-primary">Preview</span>
          ) : null}
          {isCompleted ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="size-3" aria-hidden />
              Completed
            </span>
          ) : null}
        </div>
        <h1 className="mt-2 text-xl font-bold tracking-tight text-ink sm:text-2xl">{lesson.title}</h1>
        {lesson.description ? (
          <p className="mt-1.5 text-sm leading-6 text-ink-muted">{lesson.description}</p>
        ) : null}
      </header>

      {/* Media / content */}
      {isVideo ? <LessonPlayer lesson={lesson} /> : null}

      {isText && sanitizedHtml ? (
        <div
          className="prose prose-sm max-w-none rounded-2xl border border-line bg-surface p-6 text-ink shadow-card prose-headings:text-ink prose-a:text-primary dark:prose-invert"
          // Lesson HTML is instructor-authored course content from our own backend.
          dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
        />
      ) : null}

      {isText && !sanitizedHtml ? (
        <div className="rounded-2xl border border-line bg-surface p-6 text-sm text-ink-muted shadow-card">
          <FileText className="mb-2 size-5 text-ink-subtle" aria-hidden />
          No text content available for this lesson yet.
        </div>
      ) : null}

      {isLive && liveSession ? <LiveSessionCard lessonId={lesson.id} fallback={liveSession} /> : null}

      {isResource && resourceContent ? (
        <div className="rounded-2xl border border-line bg-surface p-6 shadow-card">
          <h3 className="text-base font-semibold text-ink">Resources</h3>
          {resourceContent.instructions ? (
            <p className="mt-2 text-sm leading-6 text-ink-muted">{resourceContent.instructions}</p>
          ) : null}
          <p className="mt-3 text-xs text-ink-subtle">
            {(resourceContent.resourceIds ?? []).length} resource
            {(resourceContent.resourceIds ?? []).length === 1 ? '' : 's'} attached — see downloads below.
          </p>
        </div>
      ) : null}

      {/* Attachments */}
      <LessonAttachments lessonId={lesson.id} />

      {/* Actions */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onPrev}
            disabled={!hasPrev}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3.5 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Previous
          </button>
          <button
            type="button"
            onClick={onNext}
            disabled={!hasNext}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3.5 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
            <ArrowRight className="size-4" aria-hidden />
          </button>
        </div>

        {!isCompleted ? (
          isLive && !liveCompletionAllowed ? (
            <div className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface-2/60 px-5 py-2.5 text-sm font-semibold text-ink-muted">
              <CalendarClock className="size-4" aria-hidden />
              {liveStatusLabel ?? 'Live session not ended yet'}
              {liveEndsAt ? (
                <span className="text-xs font-normal text-ink-subtle">
                  · ends {formatDateTime(liveEndsAt)}
                </span>
              ) : null}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onComplete(lesson.id)}
              disabled={completing}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-all',
                completing
                  ? 'cursor-wait bg-surface-2 text-ink-subtle'
                  : 'bg-primary text-primary-fg hover:-translate-y-0.5 hover:bg-primary-hover'
              )}
            >
              {completing ? 'Saving…' : 'Mark as complete'}
            </button>
          )
        ) : (
          <span className="inline-flex items-center gap-2 rounded-xl bg-emerald-500/10 px-5 py-2.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="size-4" aria-hidden />
            Completed
          </span>
        )}
      </div>
    </article>
  );
}

const STATE_META: Record<LiveSessionState, { label: string; cls: string }> = {
  scheduled: { label: 'Scheduled', cls: 'bg-surface-2 text-ink-muted' },
  preparing: { label: 'Meeting being prepared', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
  joinable: { label: 'Ready to join', cls: 'bg-sky-500/10 text-sky-600 dark:text-sky-400' },
  live: { label: 'Live now', cls: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' },
  ended: { label: 'Completed', cls: 'bg-surface-2 text-ink-muted' },
  cancelled: { label: 'Cancelled', cls: 'bg-red-500/10 text-red-600 dark:text-red-400' },
  failed: { label: 'Unavailable', cls: 'bg-red-500/10 text-red-600 dark:text-red-400' },
};

function LiveSessionCard({ lessonId, fallback }: { lessonId: string; fallback: LessonLiveSession }) {
  const session = useLiveSession(lessonId);
  const playback = useRecordingPlayback();
  const data = session.data;

  // Prefer the join-authorized API payload; fall back to curriculum data.
  const startsAt = data?.startsAt ?? fallback.startsAt;
  const endsAt = data?.endsAt ?? fallback.endsAt;
  const timezone = data?.timezone ?? fallback.timezone;
  const instructions = data?.instructions ?? fallback.instructions;
  const dayNumber = data?.dayNumber ?? fallback.dayNumber;
  const state: LiveSessionState = data?.state ?? 'scheduled';
  const canJoin = Boolean(data?.canJoin && data?.joinUrl);
  const recording = data?.recording ?? {
    status: fallback.recordingStatus ?? 'not_started',
    availableAt: fallback.recordingAvailableAt ?? null,
    recordingId: null,
  };
  const meta = STATE_META[state] ?? STATE_META.scheduled;

  function join() {
    if (data?.joinUrl) window.open(data.joinUrl, '_blank', 'noopener,noreferrer');
    else if (fallback.meetingUrl) window.open(fallback.meetingUrl, '_blank', 'noopener,noreferrer');
  }

  function watchRecording() {
    if (!recording.recordingId) return;
    playback.mutate(recording.recordingId, {
      onSuccess: (r) => window.open(r.playbackUrl, '_blank', 'noopener,noreferrer'),
    });
  }

  return (
    <div className="rounded-2xl border border-line bg-surface p-6 shadow-card">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Radio className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-ink">Live session</h3>
            {dayNumber ? <span className="text-xs font-medium text-ink-subtle">Day {dayNumber}</span> : null}
            <span className={cn('rounded-md px-2 py-0.5 text-[11px] font-semibold', meta.cls)}>{meta.label}</span>
          </div>
          {startsAt ? (
            <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-muted">
              <CalendarClock className="size-4" aria-hidden />
              {formatDateTime(startsAt)}
              {endsAt ? ` → ${formatDateTime(endsAt)}` : ''}
              {timezone ? ` (${timezone})` : ''}
            </p>
          ) : null}
          {data?.joinOpensAt && state === 'scheduled' ? (
            <p className="mt-1 text-xs text-ink-subtle">Joining opens {formatDateTime(data.joinOpensAt)}</p>
          ) : null}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {canJoin || (state === 'joinable' && fallback.meetingUrl) ? (
              <button
                type="button"
                onClick={join}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-sm font-semibold text-primary-fg hover:bg-primary-hover"
              >
                <Video className="size-4" aria-hidden />
                Join meeting
              </button>
            ) : state === 'live' ? (
              <button
                type="button"
                onClick={join}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                <Video className="size-4" aria-hidden />
                Join live class
              </button>
            ) : null}

            {recording.status === 'available' && recording.recordingId ? (
              <button
                type="button"
                onClick={watchRecording}
                disabled={playback.isPending}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3.5 py-2 text-sm font-semibold text-ink hover:bg-surface-2 disabled:opacity-60"
              >
                {playback.isPending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <PlayCircle className="size-4" aria-hidden />}
                Watch recording
              </button>
            ) : recording.status === 'processing' ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-ink-subtle">
                <Loader2 className="size-3.5 animate-spin" aria-hidden />
                Recording processing…
              </span>
            ) : null}
          </div>

          {instructions ? <p className="mt-3 text-sm leading-6 text-ink-muted">{instructions}</p> : null}
          {session.isError ? (
            <p className="mt-2 text-xs text-ink-subtle">Live session details are temporarily unavailable.</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
