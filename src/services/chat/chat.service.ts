import { apiClient } from '@/lib/api-client';
import type { ApiEnvelope } from '@/types/api';
import type {
  ChatConversation,
  ChatMessagesPage,
  CourseChatBootstrap,
  GeneralChatSummary,
  StudentChatItem,
  StudentChatsResponse,
} from '@/types/chat';

/** Student chat APIs — all routes require an authenticated student session. */

export async function listMyChats(): Promise<StudentChatsResponse> {
  const res = await apiClient.get<ApiEnvelope<StudentChatItem[]> & { general?: GeneralChatSummary }>(
    '/student/chats'
  );
  return {
    items: res.data.data,
    general: res.data.general ?? {
      conversationId: null,
      status: null,
      lastMessageAt: null,
      lastMessagePreview: '',
      unreadCount: 0,
    },
  };
}

export async function getGeneralChat(): Promise<CourseChatBootstrap> {
  const res = await apiClient.get<ApiEnvelope<CourseChatBootstrap>>('/student/chats/general');
  return res.data.data;
}

export async function getCourseChat(courseId: string): Promise<CourseChatBootstrap> {
  const res = await apiClient.get<ApiEnvelope<CourseChatBootstrap>>(
    `/student/courses/${encodeURIComponent(courseId)}/chat`
  );
  return res.data.data;
}

export async function getConversation(id: string): Promise<ChatConversation> {
  const res = await apiClient.get<ApiEnvelope<ChatConversation>>(
    `/student/chats/${encodeURIComponent(id)}`
  );
  return res.data.data;
}

export async function listMessages(
  conversationId: string,
  opts: { before?: string; limit?: number } = {}
): Promise<ChatMessagesPage> {
  const params: Record<string, string | number> = {};
  if (opts.before) params.before = opts.before;
  if (opts.limit) params.limit = opts.limit;
  const res = await apiClient.get<{
    success: boolean;
    data: ChatMessagesPage['data'];
    pagination: ChatMessagesPage['pagination'];
  }>(`/student/chats/${encodeURIComponent(conversationId)}/messages`, { params });
  return { data: res.data.data, pagination: res.data.pagination };
}

export async function sendMessage(
  conversationId: string,
  input: { content: string; clientMessageId?: string }
): Promise<{ message: import('@/types/chat').ChatMessage; conversation: ChatConversation; duplicate: boolean }> {
  const res = await apiClient.post<
    ApiEnvelope<{ message: import('@/types/chat').ChatMessage; conversation: ChatConversation; duplicate: boolean }>
  >(`/student/chats/${encodeURIComponent(conversationId)}/messages`, input);
  return res.data.data;
}

export async function markConversationRead(conversationId: string): Promise<void> {
  await apiClient.post(`/student/chats/${encodeURIComponent(conversationId)}/read`);
}
