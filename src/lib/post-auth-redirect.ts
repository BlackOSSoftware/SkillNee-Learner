import type { useRouter } from 'next/navigation';

/**
 * Post-auth redirect target.
 *
 * The public website links here with `?next=<url>` so users return to the
 * page they came from (e.g. a course page) after login/signup instead of
 * always landing on the dashboard.
 *
 * Accepted values:
 * - relative paths starting with `/` (but not `//`)
 * - absolute http(s) URLs (cross-app redirect back to the website)
 * Anything else falls back to the dashboard.
 */
export function getPostAuthRedirect(fallback = '/dashboard'): string {
  if (typeof window === 'undefined') return fallback;
  const next = new URLSearchParams(window.location.search).get('next');
  if (!next) return fallback;
  if (next.startsWith('/') && !next.startsWith('//')) return next;
  try {
    const url = new URL(next);
    if (url.protocol === 'http:' || url.protocol === 'https:') return next;
  } catch {
    // not a valid absolute URL — fall through to fallback
  }
  return fallback;
}

/** Navigate to the post-auth destination — full reload for external URLs. */
export function goAfterAuth(
  router: ReturnType<typeof useRouter>,
  fallback = '/dashboard'
): void {
  const dest = getPostAuthRedirect(fallback);
  if (/^https?:\/\//.test(dest)) {
    window.location.href = dest;
  } else {
    router.replace(dest);
  }
}
