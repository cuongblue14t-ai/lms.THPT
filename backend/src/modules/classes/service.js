import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/response.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';

export async function listClasses(query) {
  const { page, limit, skip } = parsePagination(query);
  const where = {};

  if (query.grade) where.grade = query.grade;
  if (query.academicYear) where.academicYear = query.academicYear;
  if (query.search) {
    where.name = { contains: query.search, mode: 'insensitive' };
  }

  const [items, total] = await Promise.all([
    prisma.class.findMany({
      where,
      include: { _count: { select: { students: true } } },
      orderBy: [{ academicYear: 'desc' }, { grade: 'asc' }, { name: 'asc' }],
      skip,
      take: limit,
    }),
    prisma.class.count({ where }),
  ]);

  return { items, meta: buildPaginationMeta(page, limit, total) };
}

export async function getClassById(id) {
  const cls = await prisma.class.findUnique({
    where: { id },
    include: { _count: { select: { students: true } } },
  });
  if (!cls) {
    throw new AppError(404, 'CLASS_NOT_FOUND', 'Không tìm thấy lớp học.');
  }
  return cls;
}

export async function createClass(input) {
  const name = input.name.trim();
  const academicYear = input.academicYear.trim();
  const existing = await prisma.class.findUnique({
    where: { name_academicYear: { name, academicYear } },
  });
  if (existing) {
    throw new AppError(409, 'CLASS_EXISTS', 'Lớp học đã tồn tại trong năm học này.');
  }

  return prisma.class.create({
    data: {
      name,
      grade: input.grade,
      academicYear,
      description: input.description?.trim() || null,
    },
    include: { _count: { select: { students: true } } },
  });
}

export async function updateClass(id, input) {
  const current = await prisma.class.findUnique({ where: { id } });
  if (!current) {
    throw new AppError(404, 'CLASS_NOT_FOUND', 'Không tìm thấy lớp học.');
  }

  const nextName = input.name ? input.name.trim() : current.name;
  const nextYear = input.academicYear ? input.academicYear.trim() : current.academicYear;
  if (nextName !== current.name || nextYear !== current.academicYear) {
    const dup = await prisma.class.findUnique({
      where: { name_academicYear: { name: nextName, academicYear: nextYear } },
    });
    if (dup) {
      throw new AppError(409, 'CLASS_EXISTS', 'Tên lớp đã tồn tại trong năm học này.');
    }
  }

  return prisma.class.update({
    where: { id },
    data: {
      name: nextName,
      grade: input.grade ?? current.grade,
      academicYear: nextYear,
      description: input.description !== undefined ? input.description?.trim() || null : current.description,
    },
    include: { _count: { select: { students: true } } },
  });
}

export async function listClassStudents(classId, query, requester) {
  const cls = await prisma.class.findUnique({ where: { id: classId }, select: { id: true } });
  if (!cls) {
    throw new AppError(404, 'CLASS_NOT_FOUND', 'Không tìm thấy lớp học.');
  }

  if (requester.role === 'TEACHER') {
    const assigned = await prisma.teachingAssignment.findFirst({
      where: { classId, teacherId: requester.id },
      select: { id: true },
    });
    if (!assigned) {
      throw new AppError(403, 'FORBIDDEN', 'Bạn không được phân công giảng dạy lớp học này.');
    }
  }

  const { page, limit, skip } = parsePagination(query);
  const where = { classId };
  if (query.search) {
    where.student = {
      OR: [
        { fullName: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
      ],
    };
  }

  const [enrollments, total] = await Promise.all([
    prisma.classStudent.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            email: true,
            fullName: true,
            role: true,
            isActive: true,
            studentProfile: true,
          },
        },
      },
      orderBy: { enrolledAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.classStudent.count({ where }),
  ]);

  return { items: enrollments, meta: buildPaginationMeta(page, limit, total) };
}

export async function enrollStudent(classId, studentId) {
  const [cls, student] = await Promise.all([
    prisma.class.findUnique({ where: { id: classId }, select: { id: true } }),
    prisma.user.findUnique({ where: { id: studentId }, select: { id: true, role: true, isActive: true } }),
  ]);

  if (!cls) throw new AppError(404, 'CLASS_NOT_FOUND', 'Không tìm thấy lớp học.');
  if (!student) throw new AppError(404, 'STUDENT_NOT_FOUND', 'Không tìm thấy học sinh.');
  if (student.role !== 'STUDENT' || !student.isActive) {
    throw new AppError(400, 'INVALID_STUDENT', 'Tài khoản được chọn không phải học sinh đang hoạt động.');
  }

  const existing = await prisma.classStudent.findUnique({
    where: { classId_studentId: { classId, studentId } },
  });
  if (existing) {
    throw new AppError(409, 'ALREADY_ENROLLED', 'Học sinh đã thuộc lớp học này.');
  }

  return prisma.classStudent.create({
    data: { classId, studentId },
    include: {
      student: {
        select: { id: true, email: true, fullName: true, studentProfile: true },
      },
    },
  });
}

export async function removeStudent(classId, studentId) {
  const existing = await prisma.classStudent.findUnique({
    where: { classId_studentId: { classId, studentId } },
  });
  if (!existing) {
    throw new AppError(404, 'ENROLLMENT_NOT_FOUND', 'Học sinh không nằm trong lớp học này.');
  }

  await prisma.classStudent.delete({
    where: { classId_studentId: { classId, studentId } },
  });
}

export async function deleteClass(id) {
  const existing = await prisma.class.findUnique({
    where: { id },
    select: { id: true, _count: { select: { courses: true } } },
  });
  if (!existing) {
    throw new AppError(404, 'CLASS_NOT_FOUND', 'Không tìm thấy lớp học.');
  }
  if (existing._count.courses > 0) {
    throw new AppError(409, 'CLASS_IN_USE', 'Lớp học đang có khóa học liên kết, không thể xóa.');
  }

  await prisma.class.delete({ where: { id } });
}
