'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Clock, MessageSquare, Star, XCircle } from 'lucide-react';
import { EmptyState, ErrorState, Skeleton } from '@/components/commerce/state-views';
import { ReviewCard } from './review-card';
import {
  ReviewFormFields,
  ReviewSubmitBar,
  reviewErrorMessage,
  toPayload,
  validateReviewForm,
  type ReviewFormValues,
} from './review-form';
import { useMyCourses } from '@/hooks/enrollment/use-enrollment';
import { useMyReviews, useSubmitReview, useUpdateReview } from '@/hooks/reviews/use-reviews';
import { cn } from '@/lib/cn';
import type { MyReview } from '@/types/reviews';

const EMPTY_FORM: ReviewFormValues = { rating: 0, title: '', comment: '' };

function StatCard({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  tone: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card">
      <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl', tone)}>
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xl font-bold leading-none text-ink">{value}</p>
        <p className="mt-1 truncate text-xs font-medium text-ink-muted">{label}</p>
      </div>
    </div>
  );
}

function SubmitReviewCard() {
  const router = useRouter();
  const coursesQuery = useMyCourses('active');
  const reviewsQuery = useMyReviews();
  const submit = useSubmitReview();

  const [courseId, setCourseId] = useState('');
  const [values, setValues] = useState<ReviewFormValues>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const reviewedCourseIds = useMemo(
    () => new Set((reviewsQuery.data ?? []).map((r) => r.courseId).filter(Boolean)),
    [reviewsQuery.data]
  );

  const eligibleCourses = useMemo(
    () =>
      (coursesQuery.data?.courses ?? []).filter(
        (c) => c.course?.id && !reviewedCourseIds.has(c.course.id)
      ),
    [coursesQuery.data, reviewedCourseIds]
  );

  const allReviewed =
    coursesQuery.isSuccess &&
    (coursesQuery.data?.courses.length ?? 0) > 0 &&
    eligibleCourses.length === 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    if (!courseId) {
      setError('Please choose a course to review.');
      return;
    }
    const validation = validateReviewForm(values);
    if (validation) {
      setError(validation);
      return;
    }
    try {
      await submit.mutateAsync({ courseId, payload: toPayload(values) });
      setValues(EMPTY_FORM);
      setCourseId('');
      setSuccess(true);
    } catch (err) {
      setError(reviewErrorMessage(err, 'Could not submit your review. Please try again.'));
    }
  }

  return (
    <section className="rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-6">
      <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
        <MessageSquare className="size-5 text-primary" aria-hidden />
        Write a review
      </h2>
      <p className="mt-1 text-sm text-ink-muted">
        Share feedback on courses you&apos;re enrolled in. Reviews are checked by our team before
        appearing publicly.
      </p>

      {coursesQuery.isPending ? (
        <div className="mt-5 space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : coursesQuery.isError ? (
        <p className="mt-4 rounded-lg border border-line bg-surface-2 px-3.5 py-2.5 text-sm text-ink-muted">
          Couldn&apos;t load your enrolled courses.
        </p>
      ) : eligibleCourses.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-line bg-surface-2/60 px-4 py-6 text-center">
          <p className="text-sm font-medium text-ink">
            {allReviewed ? 'You\u2019ve reviewed all your courses' : 'No courses available to review'}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {allReviewed
              ? 'Thanks for your feedback — you can edit your reviews below.'
              : 'Enroll in a course to share your experience.'}
          </p>
          {!allReviewed ? (
            <button
              type="button"
              onClick={() => router.push('/courses')}
              className="mt-3 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-fg transition-colors hover:bg-primary-hover"
            >
              Browse courses
            </button>
          ) : null}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <label htmlFor="review-course" className="mb-1.5 block text-sm font-medium text-ink">
              Course
            </label>
            <select
              id="review-course"
              value={courseId}
              disabled={submit.isPending}
              onChange={(e) => setCourseId(e.target.value)}
              className="w-full rounded-lg border border-line bg-field px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
            >
              <option value="">Select a course…</option>
              {eligibleCourses.map((c) => (
                <option key={c.enrollmentId} value={c.course!.id}>
                  {c.course!.title}
                </option>
              ))}
            </select>
          </div>

          <ReviewFormFields values={values} onChange={setValues} disabled={submit.isPending} />

          {success ? (
            <p className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 px-3.5 py-2.5 text-sm text-success" role="status">
              <CheckCircle2 className="size-4 shrink-0" aria-hidden />
              Thanks! Your review was submitted and is pending moderation.
            </p>
          ) : null}

          <ReviewSubmitBar
            submitting={submit.isPending}
            error={error}
            submitLabel="Submit review"
          />
        </form>
      )}
    </section>
  );
}

function EditReviewModal({
  review,
  onClose,
}: {
  review: MyReview;
  onClose: () => void;
}) {
  const update = useUpdateReview();
  const [values, setValues] = useState<ReviewFormValues>({
    rating: review.rating,
    title: review.title || '',
    comment: review.comment || '',
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    const validation = validateReviewForm(values);
    if (validation) {
      setError(validation);
      return;
    }
    try {
      await update.mutateAsync({ reviewId: review.id, payload: toPayload(values) });
      setSuccess(true);
      setTimeout(onClose, 900);
    } catch (err) {
      setError(reviewErrorMessage(err, 'Could not update your review. Please try again.'));
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Edit review">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div className="relative flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-line bg-surface shadow-pop sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-ink">Edit review</h2>
            <p className="mt-0.5 truncate text-xs text-ink-muted">{review.course?.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink"
            aria-label="Close"
          >
            <XCircle className="size-5" aria-hidden />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4" noValidate>
          <ReviewFormFields values={values} onChange={setValues} disabled={update.isPending} idPrefix="edit-review" />

          {success ? (
            <p className="mt-4 flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 px-3.5 py-2.5 text-sm text-success" role="status">
              <CheckCircle2 className="size-4 shrink-0" aria-hidden />
              Updated — your review is back in pending moderation.
            </p>
          ) : null}

          <div className="mt-5">
            <ReviewSubmitBar
              submitting={update.isPending}
              error={error}
              submitLabel="Save changes"
              onCancel={onClose}
            />
          </div>
          <p className="mt-3 text-center text-[11px] text-ink-subtle">
            Edited reviews return to pending moderation.
          </p>
        </form>
      </div>
    </div>
  );
}

export function ReviewsBrowser() {
  const reviewsQuery = useMyReviews();
  const [editing, setEditing] = useState<MyReview | null>(null);

  const reviews = reviewsQuery.data ?? [];
  const stats = useMemo(() => {
    const s = { total: reviews.length, pending: 0, approved: 0, rejected: 0 };
    for (const r of reviews) {
      if (r.status === 'pending') s.pending += 1;
      else if (r.status === 'approved') s.approved += 1;
      else if (r.status === 'rejected') s.rejected += 1;
    }
    return s;
  }, [reviews]);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">My Reviews</h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Rate your courses and track the moderation status of your feedback.
        </p>
      </div>

      {/* Stats */}
      {reviewsQuery.isPending ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[68px] rounded-2xl" />
          ))}
        </div>
      ) : reviewsQuery.isError ? null : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard
            icon={<Star className="size-5 text-primary" aria-hidden />}
            label="Total reviews"
            value={stats.total}
            tone="bg-primary/10"
          />
          <StatCard
            icon={<Clock className="size-5 text-warning" aria-hidden />}
            label="Pending"
            value={stats.pending}
            tone="bg-warning/10"
          />
          <StatCard
            icon={<CheckCircle2 className="size-5 text-success" aria-hidden />}
            label="Approved"
            value={stats.approved}
            tone="bg-success/10"
          />
          <StatCard
            icon={<XCircle className="size-5 text-danger" aria-hidden />}
            label="Rejected"
            value={stats.rejected}
            tone="bg-danger/10"
          />
        </div>
      )}

      {/* Submit form */}
      <SubmitReviewCard />

      {/* Review list */}
      <section>
        <h2 className="mb-3 text-base font-semibold text-ink">Your submitted reviews</h2>
        {reviewsQuery.isPending ? (
          <div className="space-y-4">
            {Array.from({ length: 2 }).map((_, i) => (
              <Skeleton key={i} className="h-36 w-full rounded-2xl" />
            ))}
          </div>
        ) : reviewsQuery.isError ? (
          <ErrorState
            title="Couldn't load your reviews"
            onRetry={() => reviewsQuery.refetch()}
            retrying={reviewsQuery.isFetching}
          />
        ) : reviews.length === 0 ? (
          <EmptyState
            icon={<MessageSquare className="size-6" aria-hidden />}
            title="No reviews yet"
            description="Pick an enrolled course above and share your experience — it only takes a minute."
          />
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <ReviewCard key={review.id} review={review} onEdit={setEditing} />
            ))}
          </div>
        )}
      </section>

      {editing ? <EditReviewModal review={editing} onClose={() => setEditing(null)} /> : null}
    </div>
  );
}
