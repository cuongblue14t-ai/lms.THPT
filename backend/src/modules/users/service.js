import crypto from 'node:crypto';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/response.js';
import { hashPassword } from '../../utils/password.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';

export const USER_SAFE_SELECT = {
  id: true,
  email: true,
  fullName: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  studentProfile: true,
  teacherProfile: true,
};

function generateCode(prefix) {
  const year = new Date().getFullYear();
  return `${prefix}${year}${crypto.randomInt(10000, 99999)}`;
}

export async function getAdminStats() {
  const [totalUsers, adminCount, teacherCount, studentCount, classCount, subjectCount, courseCount, assignmentCount] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: 'ADMIN' } }),
      prisma.user.count({ where: { role: 'TEACHER' } }),
      prisma.user.count({ where: { role: 'STUDENT' } }),
      prisma.class.count(),
      prisma.subject.count(),
      prisma.course.count(),
      prisma.teachingAssignment.count(),
    ]);

  return {
    totalUsers,
    adminCount,
    teacherCount,
    studentCount,
    classCount,
    subjectCount,
    courseCount,
    teachingAssignmentCount: assignmentCount,
  };
}

export async function listUsers(query) {
  const { page, limit, skip } = parsePagination(query);
  const where = {};

  if (query.role) where.role = query.role;
  if (query.isActive === 'true') where.isActive = true;
  if (query.isActive === 'false') where.isActive = false;
  if (query.search) {
    where.OR = [
      { fullName: { contains: query.search, mode: 'insensitive' } },
      { email: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: USER_SAFE_SELECT,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.user.count({ where }),
  ]);

  return { items, meta: buildPaginationMeta(page, limit, total) };
}

export async function getUserById(id) {
  const user = await prisma.user.findUnique({ where: { id }, select: USER_SAFE_SELECT });
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Không tìm thấy người dùng.');
  }
  return user;
}

export async function createUserWithProfile(input) {
  const email = input.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError(409, 'EMAIL_EXISTS', 'Email đã được sử dụng.');
  }

  const passwordHash = await hashPassword(input.password);
  const profileData = await prepareProfileCreate(input);

  return prisma.$transaction((tx) =>
    tx.user.create({
      data: {
        email,
        passwordHash,
        fullName: input.fullName.trim(),
        role: input.role,
        isActive: true,
        ...profileData,
      },
      select: USER_SAFE_SELECT,
    }),
  );
}

async function prepareProfileCreate(input) {
  if (input.role === 'STUDENT') {
    const code = input.studentProfile?.studentCode?.trim() || generateCode('HS');
    const dup = await prisma.studentProfile.findUnique({ where: { studentCode: code } });
    if (dup) throw new AppError(409, 'STUDENT_CODE_EXISTS', 'Mã học sinh đã tồn tại.');
    return { studentProfile: { create: { ...input.studentProfile, studentCode: code } } };
  }

  if (input.role === 'TEACHER') {
    const code = input.teacherProfile?.teacherCode?.trim() || generateCode('GV');
    const dup = await prisma.teacherProfile.findUnique({ where: { teacherCode: code } });
    if (dup) throw new AppError(409, 'TEACHER_CODE_EXISTS', 'Mã giáo viên đã tồn tại.');
    return { teacherProfile: { create: { ...input.teacherProfile, teacherCode: code } } };
  }

  return {};
}

function pickNullableStrings(source, keys) {
  const result = {};
  for (const key of keys) {
    if (source[key] !== undefined) {
      result[key] = source[key].trim() || null;
    }
  }
  return result;
}

async function prepareProfileUpdate(existing, input) {
  if (existing.role === 'STUDENT' && input.studentProfile) {
    const code =
      input.studentProfile.studentCode?.trim() || existing.studentProfile?.studentCode || generateCode('HS');
    if (code !== existing.studentProfile?.studentCode) {
      const dup = await prisma.studentProfile.findUnique({ where: { studentCode: code } });
      if (dup && dup.userId !== existing.id) {
        throw new AppError(409, 'STUDENT_CODE_EXISTS', 'Mã học sinh đã tồn tại.');
      }
    }
    const fields = {
      studentCode: code,
      ...pickNullableStrings(input.studentProfile, ['gender', 'phone', 'address', 'parentPhone']),
    };
    return { studentProfile: { upsert: { create: fields, update: fields } } };
  }

  if (existing.role === 'TEACHER' && input.teacherProfile) {
    const code =
      input.teacherProfile.teacherCode?.trim() || existing.teacherProfile?.teacherCode || generateCode('GV');
    if (code !== existing.teacherProfile?.teacherCode) {
      const dup = await prisma.teacherProfile.findUnique({ where: { teacherCode: code } });
      if (dup && dup.userId !== existing.id) {
        throw new AppError(409, 'TEACHER_CODE_EXISTS', 'Mã giáo viên đã tồn tại.');
      }
    }
    const fields = {
      teacherCode: code,
      ...pickNullableStrings(input.teacherProfile, ['specialization', 'degree', 'phone', 'bio']),
    };
    return { teacherProfile: { upsert: { create: fields, update: fields } } };
  }

  return {};
}

export async function updateUserWithProfile(id, input) {
  const existing = await prisma.user.findUnique({
    where: { id },
    include: { studentProfile: true, teacherProfile: true },
  });
  if (!existing) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Không tìm thấy người dùng.');
  }

  const profileUpdate = await prepareProfileUpdate(existing, input);

  return prisma.$transaction((tx) =>
    tx.user.update({
      where: { id },
      data: {
        ...(input.fullName ? { fullName: input.fullName.trim() } : {}),
        ...profileUpdate,
      },
      select: USER_SAFE_SELECT,
    }),
  );
}

export async function updateUserStatus(id, isActive, currentAdminId) {
  if (id === currentAdminId && !isActive) {
    throw new AppError(400, 'CANNOT_LOCK_SELF', 'Không thể tự khóa tài khoản quản trị đang đăng nhập.');
  }

  const existing = await prisma.user.findUnique({ where: { id }, select: { id: true } });
  if (!existing) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Không tìm thấy người dùng.');
  }

  return prisma.user.update({
    where: { id },
    data: { isActive },
    select: USER_SAFE_SELECT,
  });
}

export async function deleteUser(id, currentAdminId) {
  if (id === currentAdminId) {
    throw new AppError(400, 'CANNOT_DELETE_SELF', 'Không thể tự xóa tài khoản quản trị đang đăng nhập.');
  }

  const existing = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      _count: {
        select: {
          teachingAssignments: true,
          coursesTaught: true,
          uploadedMaterials: true,
          submissions: true,
          gradedSubmissions: true,
          quizAttempts: true,
        },
      },
    },
  });
  if (!existing) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Không tìm thấy người dùng.');
  }

  const hasAcademicData = Object.values(existing._count).some((count) => count > 0);
  if (hasAcademicData) {
    throw new AppError(
      409,
      'USER_HAS_DATA',
      'Tài khoản đã phát sinh dữ liệu giảng dạy hoặc học tập, không thể xóa cứng; vui lòng dùng chức năng Khóa tài khoản.',
    );
  }

  await prisma.user.delete({ where: { id } });
}
