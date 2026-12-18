import { apiClient } from '@/lib/api-client';
import type { ApiEnvelope } from '@/types/api';
import type {
  CompleteLessonResult,
  CourseProgress,
  LearningCurriculum,
  LearningLesson,
  LessonAttachment,
  LiveScheduleSession,
  PlaybackAuth,
  RecordingPlayback,
  StudentLiveSession,
} from '@/types/learning';

/** Authenticated learning APIs — enrollment-gated, backend enforces access. */

export async function getCourseProgress(courseId: string): Promise<CourseProgress> {
  const res = await apiClient.get<ApiEnvelope<{ progress: CourseProgress }>>(
    `/student/courses/${encodeURIComponent(courseId)}/progress`
  );
  return res.data.data.progress;
}

export async function getLearningCurriculum(courseId: string): Promise<LearningCurriculum> {
  const res = await apiClient.get<ApiEnvelope<LearningCurriculum>>(
    `/learning/courses/${encodeURIComponent(courseId)}/curriculum`
  );
  return res.data.data;
}

export async function getLearningLesson(lessonId: string): Promise<LearningLesson> {
  const res = await apiClient.get<ApiEnvelope<LearningLesson>>(
    `/learning/lessons/${encodeURIComponent(lessonId)}`
  );
  return res.data.data;
}

export async function getPlaybackAuth(lessonId: string): Promise<PlaybackAuth> {
  const res = await apiClient.get<ApiEnvelope<PlaybackAuth>>(
    `/learning/lessons/${encodeURIComponent(lessonId)}/video/playback`
  );
  return res.data.data;
}

/**
 * Renew an expired/expiring playback token. Same backend authorization as
 * getPlaybackAuth — verifies enrollment and returns a fresh signed token.
 */
export async function renewPlaybackToken(lessonId: string): Promise<PlaybackAuth> {
  const res = await apiClient.post<ApiEnvelope<PlaybackAuth>>(
    `/learning/lessons/${encodeURIComponent(lessonId)}/playback-token`
  );
  return res.data.data;
}

export async function listLessonAttachments(lessonId: string): Promise<LessonAttachment[]> {
  const res = await apiClient.get<ApiEnvelope<{ attachments: LessonAttachment[] }>>(
    `/learning/lessons/${encodeURIComponent(lessonId)}/attachments`
  );
  return res.data.data.attachments;
}

/** Join-authorized live session state — returns joinUrl only when allowed. */
export async function getLiveSession(lessonId: string): Promise<StudentLiveSession> {
  const res = await apiClient.get<ApiEnvelope<StudentLiveSession>>(
    `/learning/lessons/${encodeURIComponent(lessonId)}/live-session`
  );
  return res.data.data;
}

/** Fresh short-lived recording playback URL (enrollment-gated). */
export async function getRecordingPlayback(recordingId: string): Promise<RecordingPlayback> {
  const res = await apiClient.get<ApiEnvelope<RecordingPlayback>>(
    `/learning/live-recordings/${encodeURIComponent(recordingId)}/playback`
  );
  return res.data.data;
}

/** Student calendar feed — live sessions across enrolled courses in a date range. */
export async function getLiveSchedule(params?: {
  from?: string;
  to?: string;
}): Promise<LiveScheduleSession[]> {
  const query = new URLSearchParams();
  if (params?.from) query.set('from', params.from);
  if (params?.to) query.set('to', params.to);
  const qs = query.toString();
  const res = await apiClient.get<ApiEnvelope<{ sessions: LiveScheduleSession[] }>>(
    `/learning/schedule${qs ? `?${qs}` : ''}`
  );
  return res.data.data.sessions;
}

export async function completeLesson(
  lessonId: string,
  watchDurationSeconds?: number
): Promise<CompleteLessonResult> {
  const res = await apiClient.post<ApiEnvelope<CompleteLessonResult>>(
    `/student/lessons/${encodeURIComponent(lessonId)}/complete`,
    watchDurationSeconds != null ? { watchDurationSeconds } : {}
  );
  return res.data.data;
}

function filenameFromDisposition(header?: string): string | null {
  if (!header) return null;
  const match = /filename\*?=(?:UTF-8''|")?([^";]+)/i.exec(header);
  return match ? decodeURIComponent(match[1].trim()) : null;
}

async function downloadBlob(url: string): Promise<{ blob: Blob; filename: string }> {
  const res = await apiClient.get<Blob>(url, { responseType: 'blob' });
  const filename =
    filenameFromDisposition(res.headers['content-disposition']) || 'download';
  return { blob: res.data, filename };
}

export async function downloadLessonAttachment(
  lessonId: string,
  fileId: string
): Promise<{ blob: Blob; filename: string }> {
  return downloadBlob(
    `/learning/lessons/${encodeURIComponent(lessonId)}/attachments/${encodeURIComponent(fileId)}/download`
  );
}

export async function downloadResource(resourceId: string): Promise<{ blob: Blob; filename: string }> {
  return downloadBlob(`/learning/resources/${encodeURIComponent(resourceId)}/download`);
}
