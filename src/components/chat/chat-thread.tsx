'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowDown, Headset, SendHorizonal, User as UserIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { ChatUserRef, CourseChatBootstrap } from '@/types/chat';
import type { OptimisticMessage } from '@/hooks/chat/use-chat';
import {
  displayName,
  formatDaySeparator,
  formatMessageTime,
  initialsOf,
  messageStatusLabel,
  sameDay,
} from './chat-utils';

function Avatar({ user, size = 'md' }: { user: ChatUserRef | null | undefined; size?: 'sm' | 'md' }) {
  const cls = size === 'sm' ? 'size-8 text-[11px]' : 'size-10 text-xs';
  if (user?.profileImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={user.profileImage} alt={displayName(user)} className={cn('rounded-full object-cover ring-1 ring-line', cls)} />
    );
  }
  return (
    <span className={cn('flex items-center justify-center rounded-full bg-primary/10 font-semibold text-primary ring-1 ring-primary/20', cls)}>
      {user?.role === 'support' ? <Headset className="size-4" aria-hidden /> : initialsOf(user)}
    </span>
  );
}

function DaySeparator({ label }: { label: string }) {
  return (
    <div className="my-4 flex items-center gap-3" role="separator">
      <span className="h-px flex-1 bg-line" />
      <span className="rounded-full bg-surface-2 px-3 py-1 text-[11px] font-medium text-ink-muted">{label}</span>
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

interface ChatThreadProps {
  bootstrap: CourseChatBootstrap;
  messages: OptimisticMessage[];
  hasMore: boolean;
  loadingOlder: boolean;
  initialLoading: boolean;
  onLoadOlder: () => void;
  onSend: (content: string) => Promise<void> | void;
  onRetry: (clientMessageId: string) => void;
  currentUserId: string;
  /** When true the composer is disabled (e.g. course chat turned off by admin). */
  readOnly?: boolean;
  /** e.g. "Rahul is typing…" — shown above the composer when the peer types. */
  typingLabel?: string | null;
  /** Called when the user types/stops typing (for the socket typing event). */
  onTyping?: (isTyping: boolean) => void;
  /** Set when the initial message load failed (e.g. 404 access denied). */
  loadError?: string | null;
  /** Retry the initial message load. */
  onRetryLoad?: () => void;
}

export function ChatThread({
  bootstrap,
  messages,
  hasMore,
  loadingOlder,
  initialLoading,
  onLoadOlder,
  onSend,
  onRetry,
  currentUserId,
  readOnly = false,
  typingLabel = null,
  onTyping,
  loadError = null,
  onRetryLoad,
}: ChatThreadProps) {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);
  const counterpart = bootstrap.counterpart;
  const isSupport = bootstrap.kind === 'student_support' || bootstrap.kind === 'general';

  // Auto-scroll to bottom on new messages when already near bottom.
  useEffect(() => {
    const el = scrollRef.current;
    if (el && stickToBottom.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages.length, messages[messages.length - 1]?.id]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    if (el.scrollTop < 60 && hasMore && !loadingOlder) {
      const prevHeight = el.scrollHeight;
      onLoadOlder();
      // Restore scroll position after older messages prepend.
      requestAnimationFrame(() => {
        if (el) el.scrollTop = el.scrollHeight - prevHeight;
      });
    }
  };

  const submit = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    onTyping?.(false);
    stickToBottom.current = true;
    try {
      await onSend(text);
      setDraft('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="relative flex h-full min-h-0 min-w-0 flex-col">
      {/* Header */}
      <div className="flex shrink-0 items-center gap-3 border-b border-line bg-surface px-4 py-3">
        <Avatar user={counterpart} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink">{displayName(counterpart)}</p>
          <p className="truncate text-xs text-ink-muted">
            {isSupport ? 'SkillBee Support Team' : bootstrap.course?.title ?? 'Course chat'}
            {isSupport ? ' · We typically reply within a few hours' : ''}
          </p>
        </div>
        {isSupport ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary">
            <Headset className="size-3.5" aria-hidden /> Support
          </span>
        ) : null}
      </div>

      {isSupport ? (
        <div className="shrink-0 border-b border-line bg-primary/5 px-4 py-2 text-xs text-ink-muted">
          {bootstrap.kind === 'general'
            ? 'Chat with the SkillBee team — questions, feedback or anything else.'
            : 'You can contact the SkillBee Support Team for this course.'}
        </div>
      ) : null}

      {readOnly ? (
        <div className="shrink-0 border-b border-line bg-amber-500/10 px-4 py-2 text-xs text-amber-700 dark:text-amber-300">
          Messaging is disabled for this course. You can still read earlier messages.
        </div>
      ) : null}

      {/* Messages */}
      <div ref={scrollRef} onScroll={handleScroll} className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-4">
        {loadingOlder ? <p className="pb-2 text-center text-xs text-ink-subtle">Loading older messages…</p> : null}
        {hasMore && !loadingOlder ? (
          <button
            type="button"
            onClick={onLoadOlder}
            className="mx-auto mb-3 block rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted hover:bg-surface-2"
          >
            Load earlier messages
          </button>
        ) : null}

        {initialLoading ? (
          <div className="flex h-full items-center justify-center">
            <div className="size-8 animate-spin rounded-full border-2 border-line border-t-primary" />
          </div>
        ) : loadError && messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <p className="text-sm font-medium text-ink">Couldn&apos;t load messages</p>
            <p className="max-w-xs text-xs text-ink-muted">{loadError}</p>
            {onRetryLoad ? (
              <button
                type="button"
                onClick={onRetryLoad}
                className="mt-1 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted hover:bg-surface-2"
              >
                Retry
              </button>
            ) : null}
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-surface-2 text-ink-muted">
              <UserIcon className="size-5" aria-hidden />
            </span>
            <p className="text-sm font-medium text-ink">No messages yet</p>
            <p className="max-w-xs text-xs text-ink-muted">
              Say hello — {displayName(counterpart)} will see your message right away.
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {messages.map((msg, idx) => {
              const mine = msg.senderId === currentUserId || (!msg.senderId && msg.senderKind === 'student');
              const prev = messages[idx - 1];
              const showDay = !prev || !sameDay(prev.createdAt, msg.createdAt);
              const showSender = !mine && (!prev || prev.senderId !== msg.senderId || !sameDay(prev.createdAt, msg.createdAt));
              const failed = msg.failed;
              const pending = msg.pending;

              return (
                <div key={msg.id}>
                  {showDay ? <DaySeparator label={formatDaySeparator(msg.createdAt)} /> : null}
                  <div className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
                    <div className={cn('min-w-0 max-w-[78%] sm:max-w-[65%]', mine ? 'items-end' : 'items-start')}>
                      {showSender && !mine ? (
                        <p className="mb-0.5 px-1 text-[11px] font-medium text-ink-muted">
                          {msg.senderKind === 'support' ? 'SkillBee Support' : displayName(counterpart)}
                        </p>
                      ) : null}
                      <div
                        className={cn(
                          'rounded-2xl px-3.5 py-2 text-sm leading-relaxed shadow-sm',
                          mine
                            ? 'rounded-br-md bg-primary text-primary-fg'
                            : 'rounded-bl-md border border-line bg-surface text-ink',
                          failed && 'border border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-100'
                        )}
                      >
                        <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{msg.content}</p>
                        <div className={cn('mt-1 flex items-center gap-1.5 text-[10px]', mine ? 'justify-end text-primary-fg/70' : 'text-ink-subtle')}>
                          <span>{formatMessageTime(msg.createdAt)}</span>
                          {mine && !failed ? (
                            <span className="font-medium">{pending ? 'Sending…' : messageStatusLabel(msg.status)}</span>
                          ) : null}
                          {failed ? (
                            <button
                              type="button"
                              onClick={() => msg.clientMessageId && onRetry(msg.clientMessageId)}
                              className="inline-flex items-center gap-1 font-semibold text-rose-600 hover:underline dark:text-rose-300"
                            >
                              <AlertCircle className="size-3" aria-hidden /> Failed · Retry
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Scroll-to-bottom */}
      <ScrollToBottomButton scrollRef={scrollRef} />

      {/* Input */}
      <div className="shrink-0 border-t border-line bg-surface p-3">
        {typingLabel ? (
          <p className="mb-1.5 px-1 text-[11px] font-medium text-primary" aria-live="polite">
            {typingLabel} is typing…
          </p>
        ) : null}
        <div className="flex items-end gap-2">
          <textarea
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              onTyping?.(e.target.value.trim().length > 0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void submit();
              }
            }}
            placeholder={readOnly ? 'Messaging is disabled for this course' : 'Type a message…'}
            rows={1}
            maxLength={4000}
            disabled={readOnly}
            className="max-h-32 min-h-10 flex-1 resize-none rounded-xl border border-field-border bg-field px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60"
            aria-label="Message"
          />
          <button
            type="button"
            onClick={() => void submit()}
            disabled={readOnly || !draft.trim() || sending}
            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-fg transition-all hover:bg-primary-hover disabled:opacity-50"
            aria-label="Send message"
          >
            <SendHorizonal className="size-4.5" aria-hidden />
          </button>
        </div>
        <p className="mt-1.5 px-1 text-[10px] text-ink-subtle">Enter to send · Shift + Enter for a new line</p>
      </div>
    </div>
  );
}

function ScrollToBottomButton({ scrollRef }: { scrollRef: React.RefObject<HTMLDivElement | null> }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      setShow(el.scrollHeight - el.scrollTop - el.clientHeight > 200);
    };
    el.addEventListener('scroll', onScroll);
    return () => el.removeEventListener('scroll', onScroll);
  }, [scrollRef]);
  if (!show) return null;
  return (
    <button
      type="button"
      onClick={() => {
        const el = scrollRef.current;
        if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
      }}
      className="absolute bottom-20 right-4 flex size-9 items-center justify-center rounded-full border border-line bg-surface text-ink-muted shadow-pop transition-colors hover:text-ink"
      aria-label="Scroll to latest messages"
    >
      <ArrowDown className="size-4" aria-hidden />
    </button>
  );
}
