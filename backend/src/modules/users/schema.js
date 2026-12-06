import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/pagination.js';

const uuidParam = z.object({
  id: z.string().uuid('Mã định danh không hợp lệ.'),
});

const studentProfileSchema = z
  .object({
    studentCode: z.string().trim().min(3, 'Mã học sinh tối thiểu 3 ký tự.').max(50).optional(),
    gender: z.string().trim().max(20).optional(),
    phone: z.string().trim().max(20).optional(),
    address: z.string().trim().max(500).optional(),
    parentPhone: z.string().trim().max(20).optional(),
  })
  .optional();

const teacherProfileSchema = z
  .object({
    teacherCode: z.string().trim().min(3, 'Mã giáo viên tối thiểu 3 ký tự.').max(50).optional(),
    specialization: z.string().trim().max(150).optional(),
    degree: z.string().trim().max(100).optional(),
    phone: z.string().trim().max(20).optional(),
    bio: z.string().trim().max(1000).optional(),
  })
  .optional();

export const listUsersSchema = {
  query: paginationQuerySchema.extend({
    role: z.enum(['ADMIN', 'TEACHER', 'STUDENT']).optional(),
    isActive: z.enum(['true', 'false']).optional(),
  }),
};

export const userIdSchema = {
  params: uuidParam,
};

export const createUserSchema = {
  body: z.object({
    email: z.string({ required_error: 'Vui lòng nhập email.' }).trim().email('Email không hợp lệ.').max(255),
    password: z.string({ required_error: 'Vui lòng nhập mật khẩu.' }).min(8, 'Mật khẩu tối thiểu 8 ký tự.').max(100),
    fullName: z.string({ required_error: 'Vui lòng nhập họ và tên.' }).trim().min(2, 'Họ và tên tối thiểu 2 ký tự.').max(150),
    role: z.enum(['ADMIN', 'TEACHER', 'STUDENT'], { required_error: 'Vai trò không hợp lệ.' }),
    studentProfile: studentProfileSchema,
    teacherProfile: teacherProfileSchema,
  }),
};

export const updateUserSchema = {
  params: uuidParam,
  body: z.object({
    fullName: z.string().trim().min(2, 'Họ và tên tối thiểu 2 ký tự.').max(150).optional(),
    studentProfile: studentProfileSchema,
    teacherProfile: teacherProfileSchema,
  }),
};

export const updateUserStatusSchema = {
  params: uuidParam,
  body: z.object({
    isActive: z.boolean({ required_error: 'Trạng thái isActive phải là kiểu boolean.' }),
  }),
};
