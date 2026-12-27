'use client';

import Image from 'next/image';
import { Moon, ShieldCheck, Sun, TrendingUp } from 'lucide-react';
import type { ReactNode } from 'react';
import { BrandMark, BrandWordmark } from '@/components/brand/brand-logo';
import { useTheme } from '@/providers/theme-provider';

function ThemeToggle({ onDark = false }: { onDark?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      className={
        onDark
          ? 'inline-flex size-10 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/16'
          : 'inline-flex size-10 items-center justify-center rounded-full border border-line bg-surface text-ink-muted shadow-card transition hover:text-ink'
      }
    >
      {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );
}

const HIGHLIGHTS = [
  { icon: TrendingUp, title: 'Track progress', text: 'See lessons, quizzes and live classes in one place.' },
  { icon: ShieldCheck, title: 'Secure access', text: 'Your courses stay available only to your account.' },
];

/**
 * Premium authentication shell.
 * Desktop: branded visual panel + form card.
 * 320px and up: stacked brand header, compact card, no horizontal overflow.
 */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-canvas lg:grid lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]">
      <div className="pointer-events-none absolute inset-0 lg:hidden" aria-hidden="true">
        <Image src="/auth-hero.svg" alt="" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,16,36,0.55)_0%,rgba(8,16,36,0.78)_48%,rgba(8,16,36,0.94)_100%)]" />
      </div>

      <aside className="relative hidden overflow-hidden lg:flex lg:min-h-dvh lg:flex-col lg:justify-between lg:p-10 xl:p-14">
        <Image
          src="/auth-hero.svg"
          alt=""
          fill
          priority
          sizes="55vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-[linear-gradient(160deg,rgba(8,16,36,0.28)_0%,rgba(8,16,36,0.55)_42%,rgba(8,16,36,0.92)_100%)]" />
        <div className="absolute -left-16 top-24 size-64 rounded-full bg-[#5b8def]/20 blur-3xl" aria-hidden />
        <div className="absolute -right-10 bottom-16 size-72 rounded-full bg-[#f5b69e]/15 blur-3xl" aria-hidden />

        <div className="relative flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <BrandMark size={40} priority />
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold tracking-tight text-white">SkillBee</p>
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/60">Student Console</p>
            </div>
          </div>
        </div>

        <div className="relative max-w-lg">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#f5b69e]">Learning workspace</p>
          <h1 className="mt-4 text-4xl font-semibold leading-[1.1] tracking-tight text-white xl:text-5xl">
            Your learning journey starts here
          </h1>
          <p className="mt-4 max-w-md text-base leading-7 text-white/75">
            Access your courses, track progress, and join live classes from one calm student workspace.
          </p>
          <div className="mt-8 grid gap-3">
            {HIGHLIGHTS.map((item) => (
              <div key={item.title} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/8 px-4 py-3 backdrop-blur-md">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white">
                  <item.icon className="size-4" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{item.title}</p>
                  <p className="mt-0.5 text-sm leading-5 text-white/70">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </aside>

      <main className="relative z-10 flex min-h-dvh flex-col px-3 py-4 min-[360px]:px-4 sm:px-6 lg:items-center lg:justify-center lg:bg-canvas lg:px-10 lg:py-10">
        <div className="flex items-center justify-between gap-3 lg:absolute lg:right-8 lg:top-6">
          <div className="flex min-w-0 items-center gap-2.5 lg:hidden">
            <BrandMark size={32} priority className="rounded-lg" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">SkillBee</p>
              <p className="truncate text-[11px] text-white/70">Student console</p>
            </div>
          </div>
          <div className="ml-auto">
            <span className="lg:hidden">
              <ThemeToggle onDark />
            </span>
            <span className="hidden lg:inline-flex">
              <ThemeToggle />
            </span>
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-[26.5rem] flex-1 flex-col justify-center py-5 sm:py-8 lg:py-0">
          <div className="hidden lg:mb-6 lg:block">
            <BrandWordmark height={42} priority />
          </div>
          <div className="rounded-[1.35rem] border border-white/12 bg-surface/92 p-4 shadow-pop backdrop-blur-xl min-[360px]:rounded-[1.6rem] min-[360px]:p-5 sm:p-7 lg:border-line lg:bg-surface lg:p-8 lg:shadow-card lg:backdrop-blur-none">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
