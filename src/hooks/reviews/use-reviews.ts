'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  listMyReviews,
  submitCourseReview,
  updateMyReview,
} from '@/services/reviews/review.service';
import { queryKeys } from '@/lib/query-keys';
import type { ReviewPayload } from '@/types/reviews';

export function useMyReviews(enabled = true) {
  return useQuery({
    queryKey: queryKeys.reviews.mine,
    queryFn: listMyReviews,
    enabled,
    staleTime: 30_000,
  });
}

export function useSubmitReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ courseId, payload }: { courseId: string; payload: ReviewPayload }) =>
      submitCourseReview(courseId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.reviews.mine });
    },
  });
}

export function useUpdateReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ reviewId, payload }: { reviewId: string; payload: ReviewPayload }) =>
      updateMyReview(reviewId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.reviews.mine });
    },
  });
}
