/** Student course-review types — mirrors backend review module responses. */

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export interface ReviewCourseInstructor {
  id: string;
  firstName?: string;
  lastName?: string;
  name?: string | null;
}

export interface ReviewCourse {
  id: string;
  title: string;
  slug?: string;
  thumbnail?: { secureUrl?: string | null; url?: string | null } | null;
  instructors?: ReviewCourseInstructor[];
}

export interface MyReview {
  id: string;
  userId: string;
  courseId: string | null;
  enrollmentId: string | null;
  rating: number;
  title: string;
  comment: string;
  status: ReviewStatus;
  rejectionReason?: string | null;
  createdAt: string;
  updatedAt: string;
  course: ReviewCourse | null;
}

export interface ReviewPayload {
  rating: number;
  title?: string;
  comment?: string;
}
