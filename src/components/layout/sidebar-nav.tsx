'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { NAV_GROUPS, type NavGroup, type NavItem } from '@/lib/nav';
import { useChatUnreadDot } from '@/hooks/chat/use-chat';
import { cn } from '@/lib/cn';

/** One soft accent per nav section — same visual language as the admin console. */
const GROUP_TONE: Record<NavGroup['label'], { dot: string; tile: string; tileActive: string; icon: string; iconActive: string }> = {
  Overview: {
    dot: 'bg-primary-strong',
    tile: 'bg-primary/10 group-hover:bg-primary/15 dark:bg-primary/10 dark:group-hover:bg-primary/20',
    tileActive: 'bg-white/20 ring-white/30 dark:bg-white/20 dark:ring-white/30',
    icon: 'text-primary-strong dark:text-primary',
    iconActive: 'text-white dark:text-white',
  },
  'My Learning': {
    dot: 'bg-primary-strong',
    tile: 'bg-primary-strong/10 group-hover:bg-primary-strong/15 dark:bg-primary-strong/10 dark:group-hover:bg-primary-strong/20',
    tileActive: 'bg-white/20 ring-white/30 dark:bg-white/20 dark:ring-white/30',
    icon: 'text-primary-strong dark:text-primary',
    iconActive: 'text-white dark:text-white',
  },
  Account: {
    dot: 'bg-accent',
    tile: 'bg-accent/10 group-hover:bg-accent/15 dark:bg-accent/10 dark:group-hover:bg-accent/20',
    tileActive: 'bg-white/20 ring-white/30 dark:bg-white/20 dark:ring-white/30',
    icon: 'text-accent dark:text-accent',
    iconActive: 'text-white dark:text-white',
  },
};

function NavLink({
  item,
  tone,
  collapsed,
  showDot = false,
  onNavigate,
}: {
  item: NavItem;
  tone: (typeof GROUP_TONE)[NavGroup['label']];
  collapsed: boolean;
  showDot?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      title={collapsed ? item.label : undefined}
      className={cn(
        'group relative flex items-center gap-3 rounded-lg py-1.5 text-[13px] transition-colors duration-200',
        collapsed ? 'justify-center px-2' : 'pl-2 pr-2.5',
        active
          ? 'bg-sidebar-active font-semibold text-white'
          : 'font-medium text-sidebar-ink-muted hover:bg-sidebar-hover hover:text-sidebar-ink'
      )}
    >
      {/* Active indicator bar */}
      {!collapsed && (
        <span
          className={cn(
            'absolute inset-y-2 -left-3 w-[3px] rounded-r-full bg-linear-to-b from-primary to-primary-strong transition-opacity duration-200',
            active ? 'opacity-100' : 'opacity-0'
          )}
          aria-hidden
        />
      )}
      <span
        className={cn(
          'relative flex size-7 shrink-0 items-center justify-center rounded-md transition-all duration-200',
          active ? cn('ring-1 ring-inset', tone.tileActive) : cn(tone.tile, 'motion-safe:group-hover:scale-105')
        )}
      >
        <Icon
          className={cn('size-[15px] transition-colors duration-200', active ? tone.iconActive : tone.icon)}
          aria-hidden
        />
        {showDot ? (
          <span
            className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-danger ring-2 ring-canvas"
            aria-label="Unread messages"
          />
        ) : null}
      </span>
      {!collapsed && <span className="flex-1 truncate transition-transform duration-200 motion-safe:group-hover:translate-x-0.5">{item.label}</span>}
      {collapsed && (
        <span
          role="tooltip"
          className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink opacity-0 shadow-pop transition-opacity duration-150 group-hover:opacity-100"
        >
          {item.label}
        </span>
      )}
    </Link>
  );
}

export function SidebarNav({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const chatUnread = useChatUnreadDot();
  return (
    <nav className="sidebar-scroll flex-1 overflow-y-auto px-3 pb-6 pt-4" aria-label="Student navigation">
      {NAV_GROUPS.map((group) => {
        const tone = GROUP_TONE[group.label];
        return (
          <div key={group.label} className="mb-5 last:mb-0">
            {!collapsed ? (
              <p className="flex items-center gap-2 px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-sidebar-ink">
                <span className={cn('size-1.5 rounded-full opacity-80', tone.dot)} aria-hidden />
                {group.label}
              </p>
            ) : (
              <div className="mx-3 mb-2 border-t border-sidebar-line" aria-hidden />
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.href}>
                  <NavLink
                    item={item}
                    tone={tone}
                    collapsed={collapsed}
                    showDot={item.href === '/chat' && chatUnread}
                    onNavigate={onNavigate}
                  />
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

export function SidebarFooter({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="shrink-0 border-t border-sidebar-line p-3">
      <button
        type="button"
        onClick={onToggle}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        className={cn(
          'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-ink-muted transition-colors hover:bg-sidebar-hover hover:text-sidebar-ink',
          collapsed && 'justify-center px-2'
        )}
      >
        {collapsed ? (
          <PanelLeftOpen className="size-4.5 shrink-0" aria-hidden />
        ) : (
          <>
            <PanelLeftClose className="size-4.5 shrink-0" aria-hidden />
            <span>Collapse</span>
          </>
        )}
      </button>
    </div>
  );
}
