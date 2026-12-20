'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Headset, MessageCircle, SearchX } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useAuth } from '@/providers/auth-provider';
import { useChatList, useConversation } from '@/hooks/chat/use-chat';
import * as chatService from '@/services/chat/chat.service';
import { EmptyState, ErrorState, Skeleton } from '@/components/commerce/state-views';
import type { GeneralChatSummary, StudentChatItem } from '@/types/chat';
import { ChatThread } from './chat-thread';
import { displayName, formatListTime, initialsOf } from './chat-utils';

/** Pulsing dot pinned to an avatar's top-right corner while a chat has unread messages. */
function UnreadDot() {
  return (
    <span className="pointer-events-none absolute -right-1 -top-1 flex size-3.5" aria-hidden>
      <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
      <span className="relative inline-flex size-3.5 rounded-full border-2 border-surface bg-primary" />
    </span>
  );
}

function UnreadCount({ count }: { count: number }) {
  return (
    <span className="ml-auto flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-fg shadow-sm shadow-primary/30">
      {count > 99 ? '99+' : count}
    </span>
  );
}

function listItemClass(selected: boolean, unread: boolean) {
  return cn(
    'relative flex w-full items-center gap-3 overflow-hidden rounded-xl border px-3 py-3 text-left transition-all duration-200',
    selected
      ? 'border-primary/40 bg-primary/5'
      : unread
        ? 'border-primary/25 bg-primary/[0.07] hover:bg-primary/10'
        : 'border-transparent hover:border-line hover:bg-surface-2'
  );
}

function UnreadAccent() {
  return <span className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-primary" aria-hidden />;
}

function CourseAvatar({ item }: { item: StudentChatItem }) {
  const thumb = item.course.thumbnail;
  const url = typeof thumb === 'string' ? thumb : thumb?.secureUrl || thumb?.url;
  return (
    <span className="relative shrink-0">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="size-10 rounded-xl object-cover ring-1 ring-line" />
      ) : (
        <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
          <MessageCircle className="size-4.5" aria-hidden />
        </span>
      )}
      {item.unreadCount > 0 ? <UnreadDot /> : null}
    </span>
  );
}

function CounterpartAvatar({ item }: { item: StudentChatItem }) {
  const user = item.counterpart;
  if (user?.profileImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={user.profileImage} alt={displayName(user)} className="size-8 rounded-full object-cover ring-1 ring-line" />
    );
  }
  if (user?.role === 'support') {
    return (
      <span className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/20">
        <Headset className="size-3.5" aria-hidden />
      </span>
    );
  }
  return (
    <span className="flex size-8 items-center justify-center rounded-full bg-violet-500/10 text-xs font-semibold text-violet-600 ring-1 ring-violet-500/20 dark:text-violet-300">
      {initialsOf(user)}
    </span>
  );
}

function ChatListItem({
  item,
  selected,
  onSelect,
}: {
  item: StudentChatItem;
  selected: boolean;
  onSelect: () => void;
}) {
  const unread = item.unreadCount > 0 && !selected;
  return (
    <button type="button" onClick={onSelect} className={listItemClass(selected, unread)}>
      {unread ? <UnreadAccent /> : null}
      <CourseAvatar item={item} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className={cn('truncate text-sm text-ink', unread ? 'font-bold' : 'font-semibold')}>{item.course.title}</p>
          {unread ? <UnreadCount count={item.unreadCount} /> : null}
        </div>
        <div className="mt-0.5 flex items-center gap-1.5">
          <CounterpartAvatar item={item} />
          <p className={cn('min-w-0 flex-1 truncate text-xs', unread ? 'font-medium text-ink' : 'text-ink-muted')}>
            <span className="font-medium text-ink-subtle">{displayName(item.counterpart)}:</span>{' '}
            {item.lastMessagePreview || (item.kind === 'student_support' ? 'Course support chat' : 'Course instructor chat')}
          </p>
          {item.chatEnabled === false ? (
            <span className="shrink-0 rounded-full bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-300">
              Off
            </span>
          ) : null}
          {item.lastMessageAt ? (
            <span className={cn('shrink-0 text-[10px]', unread ? 'font-semibold text-primary' : 'text-ink-subtle')}>
              {formatListTime(item.lastMessageAt)}
            </span>
          ) : null}
        </div>
      </div>
    </button>
  );
}

function GeneralChatListItem({
  summary,
  selected,
  onSelect,
}: {
  summary: GeneralChatSummary;
  selected: boolean;
  onSelect: () => void;
}) {
  const unread = summary.unreadCount > 0 && !selected;
  return (
    <button type="button" onClick={onSelect} className={listItemClass(selected, unread)}>
      {unread ? <UnreadAccent /> : null}
      <span className="relative shrink-0">
        <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
          <Headset className="size-4.5" aria-hidden />
        </span>
        {unread ? <UnreadDot /> : null}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className={cn('truncate text-sm text-ink', unread ? 'font-bold' : 'font-semibold')}>SkillBee Support</p>
          {unread ? <UnreadCount count={summary.unreadCount} /> : null}
        </div>
        <div className="mt-0.5 flex items-center gap-1.5">
          <p className={cn('min-w-0 flex-1 truncate text-xs', unread ? 'font-medium text-ink' : 'text-ink-muted')}>
            <span className="font-medium text-ink-subtle">General chat:</span>{' '}
            {summary.lastMessagePreview || 'Questions, feedback or anything else'}
          </p>
          {summary.lastMessageAt ? (
            <span className={cn('shrink-0 text-[10px]', unread ? 'font-semibold text-primary' : 'text-ink-subtle')}>
              {formatListTime(summary.lastMessageAt)}
            </span>
          ) : null}
        </div>
      </div>
    </button>
  );
}

function SelectedChat({ item, currentUserId }: { item: StudentChatItem; currentUserId: string }) {
  const bootstrapQuery = useQuery({
    queryKey: ['chat', 'course', item.course.id],
    queryFn: () => chatService.getCourseChat(item.course.id),
    staleTime: 60_000,
  });

  const conversationId = bootstrapQuery.data?.conversation.id ?? item.conversationId;
  const thread = useConversation(conversationId);
  const typingLabel = thread.peerTyping
    ? ['admin', 'super_admin'].includes(thread.peerTyping.role)
      ? 'SkillBee Support'
      : thread.peerTyping.userName
    : null;

  if (bootstrapQuery.isPending) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="size-8 animate-spin rounded-full border-2 border-line border-t-primary" />
      </div>
    );
  }
  if (bootstrapQuery.isError || !bootstrapQuery.data) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <ErrorState
          title="Could not open chat"
          description="This course chat is unavailable right now. Please try again."
          onRetry={() => bootstrapQuery.refetch()}
          retrying={bootstrapQuery.isFetching}
        />
      </div>
    );
  }

  return (
    <ChatThread
      bootstrap={bootstrapQuery.data}
      messages={thread.messages}
      hasMore={thread.hasMore}
      loadingOlder={thread.loadingOlder}
      initialLoading={thread.initialLoading}
      onLoadOlder={thread.loadOlder}
      onSend={thread.send}
      onRetry={thread.retry}
      currentUserId={currentUserId}
      readOnly={bootstrapQuery.data.chatEnabled === false}
      typingLabel={typingLabel}
      onTyping={thread.notifyTyping}
      loadError={thread.loadError}
      onRetryLoad={() => void thread.refresh()}
    />
  );
}

function SelectedGeneralChat({ currentUserId }: { currentUserId: string }) {
  const bootstrapQuery = useQuery({
    queryKey: ['chat', 'general'],
    queryFn: () => chatService.getGeneralChat(),
    staleTime: 60_000,
  });

  const conversationId = bootstrapQuery.data?.conversation.id ?? null;
  const thread = useConversation(conversationId);
  const typingLabel = thread.peerTyping
    ? ['admin', 'super_admin'].includes(thread.peerTyping.role)
      ? 'SkillBee Support'
      : thread.peerTyping.userName
    : null;

  if (bootstrapQuery.isPending) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="size-8 animate-spin rounded-full border-2 border-line border-t-primary" />
      </div>
    );
  }
  if (bootstrapQuery.isError || !bootstrapQuery.data) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <ErrorState
          title="Could not open chat"
          description="The support chat is unavailable right now. Please try again."
          onRetry={() => bootstrapQuery.refetch()}
          retrying={bootstrapQuery.isFetching}
        />
      </div>
    );
  }

  return (
    <ChatThread
      bootstrap={bootstrapQuery.data}
      messages={thread.messages}
      hasMore={thread.hasMore}
      loadingOlder={thread.loadingOlder}
      initialLoading={thread.initialLoading}
      onLoadOlder={thread.loadOlder}
      onSend={thread.send}
      onRetry={thread.retry}
      currentUserId={currentUserId}
      typingLabel={typingLabel}
      onTyping={thread.notifyTyping}
      loadError={thread.loadError}
      onRetryLoad={() => void thread.refresh()}
    />
  );
}

export function ChatPage() {
  const { user } = useAuth();
  const chats = useChatList();
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [generalSelected, setGeneralSelected] = useState(false);
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('list');

  // Latest activity first, so a fresh reply jumps to the top; untouched chats keep enrollment order.
  const items = useMemo(() => {
    const list = [...(chats.data?.items ?? [])];
    return list.sort((a, b) => {
      const ta = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
      const tb = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
      return tb - ta;
    });
  }, [chats.data]);
  const general = chats.data?.general;
  const selected = items.find((i) => i.course.id === selectedCourseId) ?? null;
  const totalUnread =
    items.reduce((sum, i) => sum + i.unreadCount, 0) + (general?.unreadCount ?? 0);

  const openCourse = (courseId: string) => {
    setSelectedCourseId(courseId);
    setGeneralSelected(false);
    setMobileView('chat');
  };
  const openGeneral = () => {
    setGeneralSelected(true);
    setSelectedCourseId(null);
    setMobileView('chat');
  };

  return (
    <div>
      {/* Page heading — hidden on mobile while a chat is open (chat header takes over) */}
      <div className={cn('mb-4', mobileView === 'chat' && 'hidden lg:block')}>
        <h1 className="text-xl font-bold tracking-tight text-ink">Messages</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Chat with your course instructors or the SkillBee Support team.
          {totalUnread > 0 ? ` You have ${totalUnread} unread message${totalUnread === 1 ? '' : 's'}.` : ''}
        </p>
      </div>

      <div
        className={cn(
          'overflow-hidden border border-line bg-surface shadow-card',
          mobileView === 'chat'
            ? // Full-screen takeover on mobile — covers the dashboard topbar; desktop unchanged.
              'fixed inset-0 z-40 h-full rounded-none border-0 lg:static lg:h-[calc(100vh-15rem)] lg:min-h-[480px] lg:rounded-2xl lg:border'
            : 'h-[calc(100vh-15rem)] min-h-[480px] rounded-2xl'
        )}
      >
        <div className="grid h-full min-h-0 grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)]">
          {/* Course list */}
          <aside
            className={cn(
              'min-h-0 flex-col border-line bg-surface-2/50 lg:flex lg:border-r',
              mobileView === 'chat' ? 'hidden' : 'flex'
            )}
          >
            <div className="shrink-0 border-b border-line px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                Your courses · {items.length}
              </p>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-2">
              {/* Pinned general support chat — always available */}
              <ul className="mb-2 space-y-1">
                <li>
                  <GeneralChatListItem
                    summary={general ?? { conversationId: null, status: null, lastMessageAt: null, lastMessagePreview: '', unreadCount: 0 }}
                    selected={generalSelected}
                    onSelect={openGeneral}
                  />
                </li>
              </ul>
              {chats.isPending ? (
                <div className="space-y-2 p-2">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-16 rounded-xl" />
                  ))}
                </div>
              ) : chats.isError ? (
                <div className="p-4">
                  <ErrorState
                    title="Could not load chats"
                    description="Your course chats are unavailable right now."
                    onRetry={() => chats.refetch()}
                    retrying={chats.isFetching}
                  />
                </div>
              ) : items.length === 0 ? (
                <EmptyState
                  icon={<SearchX className="size-6" aria-hidden />}
                  title="No course chats yet"
                  description="Enroll in a course to start chatting with your instructor or the support team."
                />
              ) : (
                <ul className="space-y-1">
                  {items.map((item) => (
                    <li key={item.course.id}>
                      <ChatListItem
                        item={item}
                        selected={!generalSelected && selectedCourseId === item.course.id}
                        onSelect={() => openCourse(item.course.id)}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>

          {/* Thread */}
          <section className={cn('min-h-0 min-w-0', mobileView === 'list' ? 'hidden lg:block' : 'block')}>
            {generalSelected && user ? (
              <div className="flex h-full min-h-0 min-w-0 flex-col">
                <div className="flex shrink-0 items-center gap-2 border-b border-line px-3 py-2 lg:hidden">
                  <button
                    type="button"
                    onClick={() => setMobileView('list')}
                    className="flex size-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-2"
                    aria-label="Back to chats"
                  >
                    <ArrowLeft className="size-4" aria-hidden />
                  </button>
                  <p className="truncate text-sm font-semibold text-ink">SkillBee Support</p>
                </div>
                <div className="min-h-0 flex-1">
                  <SelectedGeneralChat currentUserId={user.id} />
                </div>
              </div>
            ) : selected && user ? (
              <div className="flex h-full min-h-0 min-w-0 flex-col">
                <div className="flex shrink-0 items-center gap-2 border-b border-line px-3 py-2 lg:hidden">
                  <button
                    type="button"
                    onClick={() => setMobileView('list')}
                    className="flex size-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-2"
                    aria-label="Back to chats"
                  >
                    <ArrowLeft className="size-4" aria-hidden />
                  </button>
                  <p className="truncate text-sm font-semibold text-ink">{selected.course.title}</p>
                </div>
                <div className="min-h-0 flex-1">
                  <SelectedChat item={selected} currentUserId={user.id} />
                </div>
              </div>
            ) : (
              <div className="hidden h-full items-center justify-center p-8 lg:flex">
                <div className="max-w-sm text-center">
                  <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <MessageCircle className="size-7" aria-hidden />
                  </span>
                  <h2 className="mt-4 text-base font-semibold text-ink">Select a chat</h2>
                  <p className="mt-1 text-sm text-ink-muted">
                    Message SkillBee Support or choose a course to chat with its instructor or support team.
                  </p>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
