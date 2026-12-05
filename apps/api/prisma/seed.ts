import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  console.log('Seeding University of Ibadan Distance Learning demo dataset...');

  const passwordHash = await bcrypt.hash('DemoPass123!', 10);

  const lecturer = await prisma.user.upsert({
    where: { email: 'lecturer@dlc.ui.edu.ng' },
    update: { fullName: 'Dr. Olumide Adeyemi', role: UserRole.LECTURER },
    create: {
      externalLmsId: 'ui-dlc-lec-001',
      email: 'lecturer@dlc.ui.edu.ng',
      fullName: 'Dr. Olumide Adeyemi',
      passwordHash,
      role: UserRole.LECTURER,
    },
  });

  const studentAde = await prisma.user.upsert({
    where: { email: 'student.ade@dlc.ui.edu.ng' },
    update: { fullName: 'Adebayo Ogunleye', role: UserRole.STUDENT },
    create: {
      externalLmsId: 'ui-dlc-stu-201',
      email: 'student.ade@dlc.ui.edu.ng',
      fullName: 'Adebayo Ogunleye',
      passwordHash,
      role: UserRole.STUDENT,
    },
  });

  const studentChidi = await prisma.user.upsert({
    where: { email: 'student.chidi@dlc.ui.edu.ng' },
    update: { fullName: 'Chidinma Okafor', role: UserRole.STUDENT },
    create: {
      externalLmsId: 'ui-dlc-stu-202',
      email: 'student.chidi@dlc.ui.edu.ng',
      fullName: 'Chidinma Okafor',
      passwordHash,
      role: UserRole.STUDENT,
    },
  });

  const csc201 = await prisma.course.upsert({
    where: { code: 'CSC201' },
    update: {},
    create: {
      externalLmsId: 'ui-lms-course-csc201',
      code: 'CSC201',
      title: 'Data Structures and Algorithms',
      department: 'Computer Science',
      level: '200L',
      vocabularyJson: [
        'Algorithm',
        'Data Structure',
        'Recursion',
        'Base Case',
        'Binary Tree',
        'Stack Overflow',
        'Linked List',
        'Polymorphism',
        'Encapsulation',
        'Big-O Notation',
      ],
    },
  });

  const gst101 = await prisma.course.upsert({
    where: { code: 'GST101' },
    update: {},
    create: {
      externalLmsId: 'ui-lms-course-gst101',
      code: 'GST101',
      title: 'Use of English and Communication Skills',
      department: 'General Studies',
      level: '100L',
      vocabularyJson: [
        'Academic Writing',
        'Thesis Statement',
        'Coherence',
        'Syntax',
        'Pragmatics',
        'Comprehension',
      ],
    },
  });

  const mat202 = await prisma.course.upsert({
    where: { code: 'MAT202' },
    update: {},
    create: {
      externalLmsId: 'ui-lms-course-mat202',
      code: 'MAT202',
      title: 'Linear Algebra II',
      department: 'Mathematics',
      level: '200L',
      vocabularyJson: [
        'Eigenvalue',
        'Eigenvector',
        'Determinant',
        'Vector Space',
        'Orthogonal Matrix',
        'Linear Transformation',
      ],
    },
  });

  const enrollments: Array<{ userId: string; courseId: string; role: UserRole }> = [
    { userId: lecturer.id, courseId: csc201.id, role: UserRole.LECTURER },
    { userId: lecturer.id, courseId: gst101.id, role: UserRole.LECTURER },
    { userId: lecturer.id, courseId: mat202.id, role: UserRole.LECTURER },
    // Student Ade is enrolled ONLY in CSC201 & GST101 (NOT MAT202)
    { userId: studentAde.id, courseId: csc201.id, role: UserRole.STUDENT },
    { userId: studentAde.id, courseId: gst101.id, role: UserRole.STUDENT },
    // Student Chidi is enrolled ONLY in MAT202 (NOT CSC201) — tests authorization isolation
    { userId: studentChidi.id, courseId: mat202.id, role: UserRole.STUDENT },
  ];

  for (const enr of enrollments) {
    await prisma.courseEnrollment.upsert({
      where: { userId_courseId: { userId: enr.userId, courseId: enr.courseId } },
      update: { role: enr.role },
      create: enr,
    });
  }

  console.log('Seed completed:');
  console.log('  Lecturer: lecturer@dlc.ui.edu.ng / DemoPass123! (CSC201, GST101, MAT202)');
  console.log('  Student 1: student.ade@dlc.ui.edu.ng / DemoPass123! (CSC201, GST101)');
  console.log('  Student 2: student.chidi@dlc.ui.edu.ng / DemoPass123! (MAT202 only)');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
