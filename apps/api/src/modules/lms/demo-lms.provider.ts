import { Injectable } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { ILmsProvider, LmsCourseSummary } from './lms.interface';

/**
 * Controlled Demo LMS Integration Adapter.
 * Replaces live UI DLC LMS API / LTI 1.3 calls during hackathon demonstration
 * while keeping the exact same authorization boundary.
 */
@Injectable()
export class DemoLmsProvider implements ILmsProvider {
  constructor(private readonly prisma: PrismaService) {}

  async getAuthorizedCourses(userId: string, userRole: UserRole): Promise<LmsCourseSummary[]> {
    if (userRole === UserRole.ADMIN) {
      const courses = await this.prisma.course.findMany({ orderBy: { code: 'asc' } });
      return courses.map((course) => ({
        id: course.id,
        externalLmsId: course.externalLmsId,
        code: course.code,
        title: course.title,
        department: course.department,
        level: course.level,
        vocabulary: Array.isArray(course.vocabularyJson) ? (course.vocabularyJson as string[]) : [],
        enrollmentRole: UserRole.ADMIN,
      }));
    }

    const enrollments = await this.prisma.courseEnrollment.findMany({
      where: { userId },
      include: { course: true },
      orderBy: { course: { code: 'asc' } },
    });

    return enrollments.map((enr) => ({
      id: enr.course.id,
      externalLmsId: enr.course.externalLmsId,
      code: enr.course.code,
      title: enr.course.title,
      department: enr.course.department,
      level: enr.course.level,
      vocabulary: Array.isArray(enr.course.vocabularyJson)
        ? (enr.course.vocabularyJson as string[])
        : [],
      enrollmentRole: enr.role,
    }));
  }

  async isUserAuthorizedForCourse(
    userId: string,
    userRole: UserRole,
    courseId: string,
  ): Promise<boolean> {
    if (userRole === UserRole.ADMIN) {
      return true;
    }
    const enrollment = await this.prisma.courseEnrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
      select: { id: true },
    });
    return Boolean(enrollment);
  }

  async canManageCourseLectures(
    userId: string,
    userRole: UserRole,
    courseId: string,
  ): Promise<boolean> {
    if (userRole === UserRole.ADMIN) {
      return true;
    }
    if (userRole !== UserRole.LECTURER) {
      return false;
    }
    const enrollment = await this.prisma.courseEnrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
      select: { role: true },
    });
    return enrollment?.role === UserRole.LECTURER || enrollment?.role === UserRole.ADMIN;
  }

  async getCourseVocabulary(courseId: string): Promise<string[]> {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: { vocabularyJson: true },
    });
    if (!course || !Array.isArray(course.vocabularyJson)) {
      return [];
    }
    return course.vocabularyJson.filter((v): v is string => typeof v === 'string');
  }
}
