'use client';

import Link from 'next/link';
import { BookOpen, Pencil } from 'lucide-react';
import { StarDisplay } from './star-rating';
import { cn } from '@/lib/cn';
import type { MyReview, ReviewStatus } from '@/types/reviews';

const STATUS_STYLES: Record<ReviewStatus, { label: string; className: string }> = {
  pending: {
    label: 'Pending moderation',
    className: 'bg-warning/10 text-warning',
  },
  approved: {
    label: 'Approved',
    className: 'bg-success/10 text-success',
  },
  rejected: {
    label: 'Rejected',
    className: 'bg-danger/10 text-danger',
  },
};

export function ReviewStatusBadge({ status }: { status: ReviewStatus }) {
  const s = STATUS_STYLES[status] ?? STATUS_STYLES.pending;
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold', s.className)}>
      {s.label}
    </span>
  );
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function ReviewCard({
  review,
  onEdit,
}: {
  review: MyReview;
  onEdit: (review: MyReview) => void;
}) {
  const course = review.course;
  const thumb = course?.thumbnail?.secureUrl || course?.thumbnail?.url;
  const instructor = course?.instructors?.[0]?.name;

  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:p-5">
        {/* Thumbnail */}
        <div className="flex shrink-0 items-center gap-3 sm:block">
          <div className="relative size-16 overflow-hidden rounded-xl border border-line bg-surface-2 sm:size-20">
            {thumb ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={thumb} alt="" className="size-full object-cover" />
            ) : (
              <span className="flex size-full items-center justify-center text-ink-subtle">
                <BookOpen className="size-5" aria-hidden />
              </span>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              {course?.slug ? (
                <Link
                  href={`/courses/${course.slug}`}
                  className="block truncate text-base font-semibold text-ink transition-colors hover:text-primary"
                >
                  {course.title || 'Course'}
                </Link>
              ) : (
                <p className="truncate text-base font-semibold text-ink">{course?.title || 'Course'}</p>
              )}
              {instructor ? (
                <p className="mt-0.5 text-xs text-ink-muted">by {instructor}</p>
              ) : null}
            </div>
            <ReviewStatusBadge status={review.status} />
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            <StarDisplay rating={review.rating} />
            <span className="text-xs text-ink-subtle">{formatDate(review.createdAt)}</span>
          </div>

          {review.title ? (
            <p className="mt-2.5 text-sm font-semibold text-ink">{review.title}</p>
          ) : null}
          {review.comment ? (
            <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ink-muted">
              {review.comment}
            </p>
          ) : null}

          {review.status === 'rejected' && review.rejectionReason ? (
            <p className="mt-2.5 rounded-lg border border-danger/20 bg-danger/5 px-3 py-2 text-xs text-danger">
              <span className="font-semibold">Moderation note:</span> {review.rejectionReason}
            </p>
          ) : null}

          <div className="mt-3.5 flex justify-end">
            <button
              type="button"
              onClick={() => onEdit(review)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink-muted transition-colors hover:border-primary/40 hover:text-primary"
            >
              <Pencil className="size-3.5" aria-hidden />
              Edit review
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
