import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/response.js';
import { assertCourseReadAccess, assertTeacherOwnsCourse } from '../../utils/courseAccess.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';
import { removeUploadedFile } from '../../middleware/upload.js';

const COURSE_INCLUDE = {
  class: { select: { id: true, name: true, grade: true, academicYear: true } },
  subject: { select: { id: true, code: true, name: true } },
  teacher: { select: { id: true, fullName: true, email: true } },
  _count: {
    select: { lessons: true, materials: true, assignments: true, quizzes: true },
  },
};

export async function getTeacherDashboard(teacherId) {
  const [courseCount, lessonCount, assignmentCount, pendingGradingCount, pendingSubmissions, recentCourses] =
    await Promise.all([
      prisma.course.count({ where: { teacherId } }),
      prisma.lesson.count({ where: { course: { teacherId } } }),
      prisma.assignment.count({ where: { course: { teacherId } } }),
      prisma.submission.count({
        where: { score: null, assignment: { course: { teacherId } } },
      }),
      prisma.submission.findMany({
        where: { score: null, assignment: { course: { teacherId } } },
        take: 5,
        orderBy: { submittedAt: 'desc' },
        select: {
          id: true,
          submittedAt: true,
          student: { select: { id: true, fullName: true, email: true } },
          assignment: {
            select: {
              id: true,
              title: true,
              course: { select: { id: true, title: true } },
            },
          },
        },
      }),
      prisma.course.findMany({
        where: { teacherId },
        take: 5,
        orderBy: { updatedAt: 'desc' },
        include: COURSE_INCLUDE,
      }),
    ]);

  return {
    stats: {
      courseCount,
      lessonCount,
      assignmentCount,
      pendingGradingCount,
    },
    pendingSubmissions,
    recentCourses,
  };
}

export async function listCourses(query, user) {
  const { page, limit, skip } = parsePagination(query);
  const where = {};

  if (query.classId) where.classId = query.classId;
  if (query.subjectId) where.subjectId = query.subjectId;
  if (query.search) {
    where.title = { contains: query.search, mode: 'insensitive' };
  }

  if (user.role === 'TEACHER') {
    where.teacherId = user.id;
  } else if (user.role === 'STUDENT') {
    where.isPublished = true;
    where.class = { students: { some: { studentId: user.id } } };
  }

  const [items, total] = await Promise.all([
    prisma.course.findMany({
      where,
      include: COURSE_INCLUDE,
      orderBy: { updatedAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.course.count({ where }),
  ]);

  return { items, meta: buildPaginationMeta(page, limit, total) };
}

export async function getCourseDetail(courseId, user) {
  await assertCourseReadAccess(courseId, user);
  return prisma.course.findUnique({
    where: { id: courseId },
    include: COURSE_INCLUDE,
  });
}

export async function createCourse(teacherId, input) {
  const assigned = await prisma.teachingAssignment.findFirst({
    where: {
      teacherId,
      classId: input.classId,
      subjectId: input.subjectId,
    },
    select: { id: true },
  });

  if (!assigned) {
    throw new AppError(
      403,
      'NOT_ASSIGNED',
      'Bạn chưa được phân công giảng dạy lớp và môn học này.',
    );
  }

  return prisma.course.create({
    data: {
      title: input.title.trim(),
      description: input.description?.trim() || null,
      classId: input.classId,
      subjectId: input.subjectId,
      teacherId,
      isPublished: input.isPublished ?? true,
    },
    include: COURSE_INCLUDE,
  });
}

export async function updateCourse(courseId, teacherId, input) {
  await assertTeacherOwnsCourse(courseId, teacherId);

  const data = {};
  if (input.title !== undefined) data.title = input.title.trim();
  if (input.description !== undefined) data.description = input.description?.trim() || null;
  if (input.isPublished !== undefined) data.isPublished = input.isPublished;

  return prisma.course.update({
    where: { id: courseId },
    data,
    include: COURSE_INCLUDE,
  });
}

export async function deleteCourse(courseId, teacherId) {
  await assertTeacherOwnsCourse(courseId, teacherId);

  const [materials, submissions] = await Promise.all([
    prisma.material.findMany({
      where: { courseId },
      select: { storedFileName: true },
    }),
    prisma.submission.findMany({
      where: { assignment: { courseId }, storedFileName: { not: null } },
      select: { storedFileName: true },
    }),
  ]);

  await prisma.course.delete({ where: { id: courseId } });

  await Promise.all([
    ...materials.map((item) => removeUploadedFile('materials', item.storedFileName)),
    ...submissions.map((item) => removeUploadedFile('submissions', item.storedFileName)),
  ]);
}
