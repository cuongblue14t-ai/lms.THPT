import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/response.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';

const TEACHING_INCLUDE = {
  teacher: {
    select: { id: true, fullName: true, email: true, teacherProfile: true },
  },
  class: { select: { id: true, name: true, grade: true, academicYear: true } },
  subject: { select: { id: true, code: true, name: true } },
};

export async function listTeachingAssignments(query) {
  const { page, limit, skip } = parsePagination(query);
  const where = {};

  if (query.teacherId) where.teacherId = query.teacherId;
  if (query.classId) where.classId = query.classId;
  if (query.subjectId) where.subjectId = query.subjectId;
  if (query.academicYear) where.academicYear = query.academicYear;

  const [items, total] = await Promise.all([
    prisma.teachingAssignment.findMany({
      where,
      include: TEACHING_INCLUDE,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.teachingAssignment.count({ where }),
  ]);

  return { items, meta: buildPaginationMeta(page, limit, total) };
}

export async function listMyTeachingAssignments(teacherId, query) {
  const { page, limit, skip } = parsePagination(query);
  const where = { teacherId };

  const [items, total] = await Promise.all([
    prisma.teachingAssignment.findMany({
      where,
      include: TEACHING_INCLUDE,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.teachingAssignment.count({ where }),
  ]);

  return { items, meta: buildPaginationMeta(page, limit, total) };
}

async function validateAssignmentReferences({ teacherId, classId, subjectId }) {
  const [teacher, cls, subject] = await Promise.all([
    prisma.user.findUnique({ where: { id: teacherId }, select: { id: true, role: true, isActive: true } }),
    prisma.class.findUnique({ where: { id: classId }, select: { id: true } }),
    prisma.subject.findUnique({ where: { id: subjectId }, select: { id: true } }),
  ]);

  if (!teacher) throw new AppError(404, 'TEACHER_NOT_FOUND', 'Không tìm thấy giáo viên.');
  if (teacher.role !== 'TEACHER' || !teacher.isActive) {
    throw new AppError(400, 'INVALID_TEACHER', 'Người dùng được chọn không phải giáo viên đang hoạt động.');
  }
  if (!cls) throw new AppError(404, 'CLASS_NOT_FOUND', 'Không tìm thấy lớp học.');
  if (!subject) throw new AppError(404, 'SUBJECT_NOT_FOUND', 'Không tìm thấy môn học.');
}

async function assertNoDuplicateAssignment({ classId, subjectId, academicYear, excludeId = null }) {
  const duplicate = await prisma.teachingAssignment.findUnique({
    where: { classId_subjectId_academicYear: { classId, subjectId, academicYear } },
  });
  if (duplicate && duplicate.id !== excludeId) {
    throw new AppError(409, 'ASSIGNMENT_EXISTS', 'Phân công giảng dạy cho lớp và môn này đã tồn tại.');
  }
}

export async function createTeachingAssignment({ teacherId, classId, subjectId, academicYear }) {
  const year = academicYear.trim();
  await validateAssignmentReferences({ teacherId, classId, subjectId });
  await assertNoDuplicateAssignment({ classId, subjectId, academicYear: year });

  return prisma.teachingAssignment.create({
    data: { teacherId, classId, subjectId, academicYear: year },
    include: TEACHING_INCLUDE,
  });
}

export async function updateTeachingAssignment(id, input) {
  const current = await prisma.teachingAssignment.findUnique({ where: { id } });
  if (!current) {
    throw new AppError(404, 'ASSIGNMENT_NOT_FOUND', 'Không tìm thấy phân công giảng dạy.');
  }

  const nextData = {
    teacherId: input.teacherId ?? current.teacherId,
    classId: input.classId ?? current.classId,
    subjectId: input.subjectId ?? current.subjectId,
    academicYear: (input.academicYear ?? current.academicYear).trim(),
  };

  await validateAssignmentReferences(nextData);
  await assertNoDuplicateAssignment({ ...nextData, excludeId: current.id });

  return prisma.teachingAssignment.update({
    where: { id },
    data: nextData,
    include: TEACHING_INCLUDE,
  });
}

export async function deleteTeachingAssignment(id) {
  const existing = await prisma.teachingAssignment.findUnique({ where: { id }, select: { id: true } });
  if (!existing) {
    throw new AppError(404, 'ASSIGNMENT_NOT_FOUND', 'Không tìm thấy phân công giảng dạy.');
  }

  await prisma.teachingAssignment.delete({ where: { id } });
}
