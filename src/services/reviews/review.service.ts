import { apiClient } from '@/lib/api-client';
import type { ApiEnvelope } from '@/types/api';
import type { MyReview, ReviewPayload } from '@/types/reviews';

/** Authenticated student review APIs. */

export async function listMyReviews(): Promise<MyReview[]> {
  const res = await apiClient.get<ApiEnvelope<{ reviews: MyReview[] }>>('/student/reviews');
  return res.data.data.reviews;
}

export async function submitCourseReview(courseId: string, payload: ReviewPayload): Promise<MyReview> {
  const res = await apiClient.post<ApiEnvelope<{ review: MyReview }>>(
    `/student/courses/${encodeURIComponent(courseId)}/reviews`,
    payload
  );
  return res.data.data.review;
}

export async function updateMyReview(reviewId: string, payload: ReviewPayload): Promise<MyReview> {
  const res = await apiClient.patch<ApiEnvelope<{ review: MyReview }>>(
    `/student/reviews/${encodeURIComponent(reviewId)}`,
    payload
  );
  return res.data.data.review;
}
