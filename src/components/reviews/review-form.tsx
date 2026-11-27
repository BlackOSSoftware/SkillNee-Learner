'use client';

import { Loader2 } from 'lucide-react';
import { StarInput } from './star-rating';
import { normalizeApiError } from '@/lib/api-error';
import type { ReviewPayload } from '@/types/reviews';

const TITLE_MAX = 150;
const COMMENT_MAX = 2000;

export interface ReviewFormValues {
  rating: number;
  title: string;
  comment: string;
}

export function ReviewFormFields({
  values,
  onChange,
  disabled = false,
  idPrefix = 'review',
}: {
  values: ReviewFormValues;
  onChange: (next: ReviewFormValues) => void;
  disabled?: boolean;
  idPrefix?: string;
}) {
  return (
    <div className="space-y-4">
      <div>
        <span className="mb-1.5 block text-sm font-medium text-ink">Your rating</span>
        <StarInput
          value={values.rating}
          disabled={disabled}
          onChange={(rating) => onChange({ ...values, rating })}
        />
      </div>

      <div>
        <label htmlFor={`${idPrefix}-title`} className="mb-1.5 block text-sm font-medium text-ink">
          Review title <span className="font-normal text-ink-subtle">(optional)</span>
        </label>
        <input
          id={`${idPrefix}-title`}
          type="text"
          value={values.title}
          maxLength={TITLE_MAX}
          disabled={disabled}
          onChange={(e) => onChange({ ...values, title: e.target.value })}
          placeholder="Sum up your experience"
          className="w-full rounded-lg border border-line bg-field px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
        />
        <p className="mt-1 text-right text-[11px] text-ink-subtle">
          {values.title.length}/{TITLE_MAX}
        </p>
      </div>

      <div>
        <label htmlFor={`${idPrefix}-comment`} className="mb-1.5 block text-sm font-medium text-ink">
          Your review <span className="font-normal text-ink-subtle">(optional)</span>
        </label>
        <textarea
          id={`${idPrefix}-comment`}
          value={values.comment}
          maxLength={COMMENT_MAX}
          rows={4}
          disabled={disabled}
          onChange={(e) => onChange({ ...values, comment: e.target.value })}
          placeholder="What did you like or dislike about this course?"
          className="w-full resize-y rounded-lg border border-line bg-field px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
        />
        <p className="mt-1 text-right text-[11px] text-ink-subtle">
          {values.comment.length}/{COMMENT_MAX}
        </p>
      </div>
    </div>
  );
}

export function validateReviewForm(values: ReviewFormValues): string | null {
  if (!values.rating || values.rating < 1 || values.rating > 5) {
    return 'Please select a star rating.';
  }
  if (!values.title.trim() && !values.comment.trim()) {
    return 'Add a title or a comment so we can share your feedback.';
  }
  return null;
}

export function toPayload(values: ReviewFormValues): ReviewPayload {
  const payload: ReviewPayload = { rating: values.rating };
  const title = values.title.trim();
  const comment = values.comment.trim();
  if (title) payload.title = title;
  if (comment) payload.comment = comment;
  return payload;
}

/** Submit button + inline error shared by create/edit flows. */
export function ReviewSubmitBar({
  submitting,
  error,
  submitLabel,
  onCancel,
}: {
  submitting: boolean;
  error: string | null;
  submitLabel: string;
  onCancel?: () => void;
}) {
  return (
    <div className="space-y-3">
      {error ? (
        <p className="rounded-lg border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink-muted transition-colors hover:bg-surface-2 disabled:opacity-60"
          >
            Cancel
          </button>
        ) : null}
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-fg transition-colors hover:bg-primary-hover disabled:opacity-60"
        >
          {submitting ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          {submitting ? 'Submitting…' : submitLabel}
        </button>
      </div>
    </div>
  );
}

export function reviewErrorMessage(err: unknown, fallback: string): string {
  const normalized = normalizeApiError(err);
  if (normalized.code === 'REVIEW_DUPLICATE') {
    return 'You have already reviewed this course.';
  }
  if (normalized.code === 'NOT_ENROLLED') {
    return 'You need an active enrollment to review this course.';
  }
  if (normalized.code === 'REVIEW_COMPLETION_REQUIRED') {
    return 'This course must be completed before you can review it.';
  }
  return normalized.message || fallback;
}

