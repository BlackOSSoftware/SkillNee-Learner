export type ChatConversationKind = 'student_instructor' | 'student_support' | 'general';
export type ChatMessageStatus = 'sent' | 'delivered' | 'read';
export type ChatSenderKind = 'student' | 'instructor' | 'support';

export interface ChatUserRef {
  id: string | null;
  name: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  profileImage: string | null;
  role?: string | null;
}

export interface ChatCourseRef {
  id: string;
  title: string;
  slug?: string;
  thumbnail?: { secureUrl?: string; url?: string } | string | null;
}

export interface StudentChatItem {
  course: ChatCourseRef;
  kind: ChatConversationKind;
  counterpart: ChatUserRef;
  conversationId: string | null;
  status: string | null;
  lastMessageAt: string | null;
  lastMessagePreview: string;
  unreadCount: number;
  /** False when the admin disabled chat for this course (history stays readable). */
  chatEnabled?: boolean;
}

/** Summary of the student's general (non-course) support chat. */
export interface GeneralChatSummary {
  conversationId: string | null;
  status: string | null;
  lastMessageAt: string | null;
  lastMessagePreview: string;
  unreadCount: number;
}

export interface StudentChatsResponse {
  items: StudentChatItem[];
  general: GeneralChatSummary;
}

export interface ChatConversation {
  id: string;
  courseId: string | null;
  kind: ChatConversationKind;
  studentId: string;
  instructorId: string | null;
  status: string;
  lastMessageAt: string | null;
  lastMessagePreview: string;
  unread: { student: number; instructor: number; support: number };
  unreadForViewer?: number;
  course?: ChatCourseRef | null;
  student?: ChatUserRef | null;
  instructor?: ChatUserRef | null;
  counterpart?: ChatUserRef | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CourseChatBootstrap {
  conversation: ChatConversation;
  course: ChatCourseRef | null;
  kind: ChatConversationKind;
  counterpart: ChatUserRef;
  instructorChatEnabled: boolean;
  /** False when the admin disabled chat for this course. */
  chatEnabled?: boolean;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderRole: string;
  senderKind: ChatSenderKind;
  content: string;
  clientMessageId: string | null;
  status: ChatMessageStatus;
  deliveredAt: string | null;
  readAt: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface ChatMessagesPage {
  data: ChatMessage[];
  pagination: { hasMore: boolean; nextBefore: string | null };
}

export interface StaffChatItem extends ChatConversation {
  course?: ChatCourseRef | null;
  student?: ChatUserRef | null;
  instructor?: ChatUserRef | null;
  counterpart?: ChatUserRef | null;
  unreadForViewer?: number;
}

export interface StaffChatsResponse {
  data: StaffChatItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number; hasNextPage: boolean; hasPreviousPage: boolean };
}
