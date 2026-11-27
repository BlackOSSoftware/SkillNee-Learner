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

function CourseAvatar({ item }: { item: StudentChatItem }) {
  const thumb = item.course.thumbnail;
  const url = typeof thumb === 'string' ? thumb : thumb?.secureUrl || thumb?.url;
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={url} alt="" className="size-10 shrink-0 rounded-xl object-cover ring-1 ring-line" />
    );
  }
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
      <MessageCircle className="size-4.5" aria-hidden />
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
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition-colors',
        selected
          ? 'border-primary/40 bg-primary/5'
          : 'border-transparent hover:border-line hover:bg-surface-2'
      )}
    >
      <CourseAvatar item={item} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-semibold text-ink">{item.course.title}</p>
          {item.unreadCount > 0 ? (
            <span className="ml-auto flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-fg">
              {item.unreadCount > 99 ? '99+' : item.unreadCount}
            </span>
          ) : null}
        </div>
        <div className="mt-0.5 flex items-center gap-1.5">
          <CounterpartAvatar item={item} />
          <p className="min-w-0 flex-1 truncate text-xs text-ink-muted">
            <span className="font-medium text-ink-subtle">{displayName(item.counterpart)}:</span>{' '}
            {item.lastMessagePreview || (item.kind === 'student_support' ? 'Course support chat' : 'Course instructor chat')}
          </p>
          {item.chatEnabled === false ? (
            <span className="shrink-0 rounded-full bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-300">
              Off
            </span>
          ) : null}
          {item.lastMessageAt ? (
            <span className="shrink-0 text-[10px] text-ink-subtle">{formatListTime(item.lastMessageAt)}</span>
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
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition-colors',
        selected ? 'border-primary/40 bg-primary/5' : 'border-transparent hover:border-line hover:bg-surface-2'
      )}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
        <Headset className="size-4.5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-semibold text-ink">SkillBee Support</p>
          {summary.unreadCount > 0 ? (
            <span className="ml-auto flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-fg">
              {summary.unreadCount > 99 ? '99+' : summary.unreadCount}
            </span>
          ) : null}
        </div>
        <div className="mt-0.5 flex items-center gap-1.5">
          <p className="min-w-0 flex-1 truncate text-xs text-ink-muted">
            <span className="font-medium text-ink-subtle">General chat:</span>{' '}
            {summary.lastMessagePreview || 'Questions, feedback or anything else'}
          </p>
          {summary.lastMessageAt ? (
            <span className="shrink-0 text-[10px] text-ink-subtle">{formatListTime(summary.lastMessageAt)}</span>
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

  const items = useMemo(() => chats.data?.items ?? [], [chats.data]);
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
