import { prisma } from '../config/prisma.js';
import { AppError } from './response.js';

export async function assertCourseReadAccess(courseId, user) {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: {
      class: { select: { id: true, name: true, grade: true, academicYear: true } },
      subject: { select: { id: true, code: true, name: true } },
      teacher: { select: { id: true, fullName: true, email: true } },
    },
  });

  if (!course) {
    throw new AppError(404, 'COURSE_NOT_FOUND', 'Không tìm thấy khóa học.');
  }

  if (user.role === 'ADMIN') {
    return course;
  }

  if (user.role === 'TEACHER') {
    if (course.teacherId !== user.id) {
      throw new AppError(403, 'FORBIDDEN', 'Bạn không phải giáo viên phụ trách khóa học này.');
    }
    return course;
  }

  if (user.role === 'STUDENT') {
    if (!course.isPublished) {
      throw new AppError(403, 'FORBIDDEN', 'Khóa học hiện chưa được mở cho học sinh.');
    }
    const enrolled = await prisma.classStudent.findUnique({
      where: {
        classId_studentId: { classId: course.classId, studentId: user.id },
      },
      select: { id: true },
    });
    if (!enrolled) {
      throw new AppError(403, 'FORBIDDEN', 'Bạn không thuộc lớp học của khóa học này.');
    }
    return course;
  }

  throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền truy cập khóa học này.');
}

export async function assertTeacherOwnsCourse(courseId, teacherId) {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { id: true, classId: true, subjectId: true, teacherId: true, title: true },
  });

  if (!course) {
    throw new AppError(404, 'COURSE_NOT_FOUND', 'Không tìm thấy khóa học.');
  }

  if (course.teacherId !== teacherId) {
    throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền thao tác trên khóa học của giáo viên khác.');
  }

  return course;
}
