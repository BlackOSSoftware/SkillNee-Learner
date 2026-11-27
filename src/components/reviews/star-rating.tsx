'use client';

import { useState } from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/cn';

/** Read-only star display. */
export function StarDisplay({ rating, className }: { rating: number; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)} aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={cn('size-4', i < rating ? 'fill-warning text-warning' : 'text-line')}
          aria-hidden
        />
      ))}
    </span>
  );
}

/** Interactive 1–5 star picker with hover preview. */
export function StarInput({
  value,
  onChange,
  disabled = false,
}: {
  value: number;
  onChange: (rating: number) => void;
  disabled?: boolean;
}) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;

  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
      {Array.from({ length: 5 }).map((_, i) => {
        const starValue = i + 1;
        const active = starValue <= shown;
        return (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={value === starValue}
            aria-label={`${starValue} star${starValue === 1 ? '' : 's'}`}
            disabled={disabled}
            onClick={() => onChange(starValue)}
            onMouseEnter={() => setHover(starValue)}
            onMouseLeave={() => setHover(0)}
            onFocus={() => setHover(starValue)}
            onBlur={() => setHover(0)}
            className={cn(
              'rounded-md p-1 transition-all duration-150',
              'hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
              disabled && 'cursor-not-allowed opacity-60'
            )}
          >
            <Star
              className={cn(
                'size-7 transition-colors sm:size-8',
                active ? 'fill-warning text-warning' : 'text-line hover:text-warning/60'
              )}
              aria-hidden
            />
          </button>
        );
      })}
      <span className="ml-2 text-sm font-medium text-ink-muted" aria-live="polite">
        {value > 0 ? `${value}/5` : 'Select a rating'}
      </span>
    </div>
  );
}
