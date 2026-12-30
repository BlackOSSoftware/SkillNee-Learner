/** Student enrollment & dashboard types — mirrors backend enrollment module responses. */

export interface StudentDashboardTotals {
  enrolledCourses: number;
  activeCourses: number;
  inProgressCourses: number;
  completedCourses: number;
  pendingCourses: number;
  expiredCourses: number;
  revokedCourses: number;
  completedRequiredLessons: number;
}

export interface UpcomingAssignment {
  id: string;
  title: string;
  dueDate: string | null;
  courseId: string;
  maximumMarks: number | null;
}

export interface RecentlyAccessedCourse {
  enrollmentId: string;
  courseId?: string;
  title?: string;
  slug?: string;
  lastAccessedAt?: string;
  progressPercentage?: number;
}

export interface RecentlyCompletedLesson {
  lessonId: string;
  courseId: string;
  completedAt: string;
}

export interface StudentDashboard {
  totals: StudentDashboardTotals;
  upcomingAssignments: UpcomingAssignment[];
  pendingAssignmentEvaluations: number;
  pendingRequiredQuizzes: number;
  recentlyAccessedCourses: RecentlyAccessedCourse[];
  recentlyCompletedLessons: RecentlyCompletedLesson[];
}

export interface MyCourseNextLesson {
  lessonId?: string;
  title?: string;
  [key: string]: unknown;
}

export interface InstallmentInfo {
  index: number;
  amountPaise: number;
  status: 'pending' | 'paid' | string;
  paidAt?: string | null;
}

export interface PaymentPlan {
  type: 'installments' | string;
  totalPaise: number;
  paidPaise: number;
  remainingPaise: number;
  paidShare: number;
  fullyPaid: boolean;
  nextInstallment?: { index: number; amountPaise: number } | null;
  installments?: InstallmentInfo[];
}

export interface MyCourse {
  enrollmentId: string;
  enrollmentStatus: string;
  enrollmentType?: string;
  enrolledAt?: string;
  enrollmentExpiresAt?: string | null;
  progressPercentage: number;
  paymentPlan?: PaymentPlan | null;
  completedLessonsCount?: number;
  totalRequiredLessons?: number;
  courseCompletionStatus?: string;
  lastAccessedAt?: string;
  completedAt?: string;
  nextIncompleteLesson?: MyCourseNextLesson | null;
  course: {
    id: string;
    title: string;
    slug: string;
    thumbnail?: { secureUrl?: string; url?: string } | null;
    status?: string;
    pricing?: { pricingType?: string; currency?: string };
    level?: string;
  };
}

export interface MyCoursesResponse {
  courses: MyCourse[];
}

export type MyCoursesFilter =
  | 'all'
  | 'active'
  | 'in_progress'
  | 'completed'
  | 'pending'
  | 'not_started'
  | 'expired';
