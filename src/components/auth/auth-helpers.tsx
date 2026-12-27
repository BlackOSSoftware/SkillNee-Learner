'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CircleAlert } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useAuth } from '@/providers/auth-provider';
import { normalizeApiError } from '@/lib/api-error';
import { goAfterAuth } from '@/lib/post-auth-redirect';
import { cn } from '@/lib/cn';

/** Standard heading block for auth pages. */
export function AuthHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-5 sm:mb-7">
      <h2 className="text-[1.45rem] font-semibold tracking-tight text-ink min-[360px]:text-2xl">{title}</h2>
      <p className="mt-1.5 text-sm leading-6 text-ink-muted">{subtitle}</p>
    </div>
  );
}

/** Inline API error banner. */
export function FormAlert({ error, className }: { error: unknown; className?: string }) {
  if (!error) return null;
  const { message } = normalizeApiError(error);
  return (
    <div
      role="alert"
      className={cn(
        'flex items-start gap-2.5 rounded-lg border border-danger/30 bg-danger/10 px-3.5 py-3 text-sm text-danger',
        className
      )}
    >
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{message}</span>
    </div>
  );
}

/** Footer row with links between auth pages. */
export function AuthLinks({ children }: { children: ReactNode }) {
  return <p className="mt-5 text-center text-sm leading-6 text-ink-muted sm:mt-6">{children}</p>;
}

export function AuthLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="font-medium text-primary hover:text-primary-hover hover:underline">
      {children}
    </Link>
  );
}

/**
 * AuthLink that carries the current `?next=` param over to the target auth
 * page, so switching between login/register never loses the post-auth
 * destination (e.g. a course page).
 */
export function AuthNextLink({ href, children }: { href: string; children: ReactNode }) {
  const [url, setUrl] = useState(href);
  useEffect(() => {
    const next = new URLSearchParams(window.location.search).get('next');
    if (next) {
      setUrl(`${href}${href.includes('?') ? '&' : '?'}next=${encodeURIComponent(next)}`);
    }
  }, [href]);
  return <AuthLink href={url}>{children}</AuthLink>;
}

/** Redirects authenticated users away from auth pages to the dashboard. */
export function GuestGuard({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === 'authenticated') goAfterAuth(router);
  }, [status, router]);

  if (status !== 'unauthenticated') {
    return (
      <div className="flex flex-1 items-center justify-center py-24" role="status" aria-label="Loading">
        <div className="size-8 animate-spin rounded-full border-2 border-line border-t-primary" />
      </div>
    );
  }

  return <>{children}</>;
}
