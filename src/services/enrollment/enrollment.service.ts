import { apiClient } from '@/lib/api-client';
import type { ApiEnvelope } from '@/types/api';
import type {
  MyCoursesFilter,
  MyCoursesResponse,
  StudentDashboard,
} from '@/types/enrollment';

/** Authenticated student enrollment APIs. */

export async function getStudentDashboard(): Promise<StudentDashboard> {
  const res = await apiClient.get<ApiEnvelope<{ dashboard: StudentDashboard }>>('/student/dashboard');
  return res.data.data.dashboard;
}

export async function listMyCourses(filter: MyCoursesFilter = 'all'): Promise<MyCoursesResponse> {
  const res = await apiClient.get<ApiEnvelope<MyCoursesResponse>>('/student/my-courses', {
    params: { filter },
  });
  return res.data.data;
}

/** Direct self-enrollment for FREE courses — no payment involved. */
export async function enrollFreeCourse(courseId: string): Promise<unknown> {
  const res = await apiClient.post<ApiEnvelope<{ enrollment: unknown }>>('/student/enrollments', {
    courseId,
  });
  return res.data.data.enrollment;
}

export interface InstallmentPaymentResult {
  order: import('@/types/commerce').Order;
  requiresPayment: boolean;
  reused?: boolean;
}

/** Create/reuse a pending order for the next installment (or full payoff). */
export async function createInstallmentPayment(
  enrollmentId: string,
  mode: 'next' | 'full' = 'next'
): Promise<InstallmentPaymentResult> {
  const res = await apiClient.post<ApiEnvelope<InstallmentPaymentResult>>(
    `/student/enrollments/${encodeURIComponent(enrollmentId)}/installment-payment`,
    { mode }
  );
  return res.data.data;
}
