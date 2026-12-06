import crypto from 'node:crypto';
import { prisma } from '../../config/prisma.js';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/response.js';
import { hashPassword, verifyPassword } from '../../utils/password.js';
import { signAccessToken } from '../../utils/jwt.js';

const USER_SAFE_SELECT = {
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

function stripPasswordHash(user) {
  if (!user) return null;
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

function buildGeneratedStudentCode() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomInt(100000, 999999);
  return `HS${year}${suffix}`;
}

export async function registerStudent({ email, password, fullName, studentCode }) {
  if (!env.allowSelfRegister) {
    throw new AppError(403, 'REGISTRATION_DISABLED', 'Chức năng tự đăng ký hiện đang tạm khóa.');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (existingUser) {
    throw new AppError(409, 'EMAIL_EXISTS', 'Email này đã được đăng ký.');
  }

  const finalStudentCode = studentCode?.trim() || buildGeneratedStudentCode();
  const existingProfile = await prisma.studentProfile.findUnique({
    where: { studentCode: finalStudentCode },
  });
  if (existingProfile) {
    throw new AppError(409, 'STUDENT_CODE_EXISTS', 'Mã học sinh đã tồn tại trong hệ thống.');
  }

  const passwordHash = await hashPassword(password);
  const createdUser = await prisma.$transaction(async (tx) =>
    tx.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        fullName: fullName.trim(),
        role: 'STUDENT',
        isActive: true,
        studentProfile: {
          create: {
            studentCode: finalStudentCode,
          },
        },
      },
      select: USER_SAFE_SELECT,
    }),
  );

  const token = signAccessToken(createdUser);
  return { token, user: createdUser };
}

export async function loginUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    include: {
      studentProfile: true,
      teacherProfile: true,
    },
  });

  if (!user) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không chính xác.');
  }

  const isMatched = await verifyPassword(password, user.passwordHash);
  if (!isMatched) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không chính xác.');
  }

  if (!user.isActive) {
    throw new AppError(403, 'ACCOUNT_LOCKED', 'Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.');
  }

  const token = signAccessToken(user);
  return { token, user: stripPasswordHash(user) };
}

export async function getCurrentUser(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: USER_SAFE_SELECT,
  });

  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản người dùng.');
  }

  return user;
}

export async function changeUserPassword(userId, { currentPassword, newPassword }) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, passwordHash: true, isActive: true },
  });

  if (!user || !user.isActive) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản đang hoạt động.');
  }

  const isCurrentValid = await verifyPassword(currentPassword, user.passwordHash);
  if (!isCurrentValid) {
    throw new AppError(400, 'INVALID_CURRENT_PASSWORD', 'Mật khẩu hiện tại không chính xác.');
  }

  const nextHash = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: nextHash },
  });
}
