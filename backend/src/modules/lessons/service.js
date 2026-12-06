import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/response.js';
import { assertCourseReadAccess, assertTeacherOwnsCourse } from '../../utils/courseAccess.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';

export async function listLessonsByCourse(courseId, query, user) {
  await assertCourseReadAccess(courseId, user);
  const { page, limit, skip } = parsePagination(query);

  const [items, total] = await Promise.all([
    prisma.lesson.findMany({
      where: { courseId },
      orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
      skip,
      take: limit,
    }),
    prisma.lesson.count({ where: { courseId } }),
  ]);

  return { items, meta: buildPaginationMeta(page, limit, total) };
}

export async function getLessonById(lessonId, user) {
  const lesson = await prisma.lesson.findUnique({ where: { id: lessonId } });
  if (!lesson) {
    throw new AppError(404, 'LESSON_NOT_FOUND', 'Không tìm thấy bài giảng.');
  }

  await assertCourseReadAccess(lesson.courseId, user);
  return lesson;
}

export async function createLesson(courseId, teacherId, input) {
  await assertTeacherOwnsCourse(courseId, teacherId);

  let nextOrder = input.orderIndex;
  if (!nextOrder) {
    const count = await prisma.lesson.count({ where: { courseId } });
    nextOrder = count + 1;
  }

  return prisma.lesson.create({
    data: {
      courseId,
      title: input.title.trim(),
      content: input.content.trim(),
      videoUrl: input.videoUrl?.trim() || null,
      orderIndex: nextOrder,
    },
  });
}

export async function updateLesson(lessonId, teacherId, input) {
  const lesson = await prisma.lesson.findUnique({ where: { id: lessonId } });
  if (!lesson) {
    throw new AppError(404, 'LESSON_NOT_FOUND', 'Không tìm thấy bài giảng.');
  }
  await assertTeacherOwnsCourse(lesson.courseId, teacherId);

  const data = {};
  if (input.title !== undefined) data.title = input.title.trim();
  if (input.content !== undefined) data.content = input.content.trim();
  if (input.videoUrl !== undefined) data.videoUrl = input.videoUrl?.trim() || null;
  if (input.orderIndex !== undefined) data.orderIndex = input.orderIndex;

  return prisma.lesson.update({ where: { id: lessonId }, data });
}

export async function deleteLesson(lessonId, teacherId) {
  const lesson = await prisma.lesson.findUnique({ where: { id: lessonId } });
  if (!lesson) {
    throw new AppError(404, 'LESSON_NOT_FOUND', 'Không tìm thấy bài giảng.');
  }
  await assertTeacherOwnsCourse(lesson.courseId, teacherId);

  await prisma.lesson.delete({ where: { id: lessonId } });
}
