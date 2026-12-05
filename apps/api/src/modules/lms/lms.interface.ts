import { UserRole } from '@prisma/client';

export const LMS_PROVIDER = Symbol('LMS_PROVIDER');

export interface LmsCourseSummary {
  id: string;
  externalLmsId: string;
  code: string;
  title: string;
  department: string;
  level: string;
  vocabulary: string[];
  enrollmentRole: UserRole;
}

export interface ILmsProvider {
  /** Return courses the authenticated user is authorized to access in the institutional LMS. */
  getAuthorizedCourses(userId: string, userRole: UserRole): Promise<LmsCourseSummary[]>;

  /** Verify whether the authenticated user has access to a specific course. */
  isUserAuthorizedForCourse(userId: string, userRole: UserRole, courseId: string): Promise<boolean>;

  /** Verify whether the authenticated user has lecturer/admin permissions for a course. */
  canManageCourseLectures(userId: string, userRole: UserRole, courseId: string): Promise<boolean>;

  /** Return course academic vocabulary for Nigerian ASR prompting. */
  getCourseVocabulary(courseId: string): Promise<string[]>;
}
