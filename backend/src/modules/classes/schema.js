import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/pagination.js';

const idParam = z.object({
  id: z.string().uuid('Mã lớp học không hợp lệ.'),
});

const gradeSchema = z.coerce
  .number({ required_error: 'Vui lòng chọn khối lớp.' })
  .int()
  .refine((v) => [10, 11, 12].includes(v), 'Khối lớp chỉ chấp nhận 10, 11 hoặc 12.');

export const listClassesSchema = {
  query: paginationQuerySchema.extend({
    grade: z.coerce.number().int().optional(),
    academicYear: z.string().trim().max(20).optional(),
  }),
};

export const classIdSchema = {
  params: idParam,
};

export const createClassSchema = {
  body: z.object({
    name: z.string({ required_error: 'Vui lòng nhập tên lớp.' }).trim().min(2, 'Tên lớp tối thiểu 2 ký tự.').max(100),
    grade: gradeSchema,
    academicYear: z.string({ required_error: 'Vui lòng nhập năm học.' }).trim().min(4, 'Năm học không hợp lệ.').max(20),
    description: z.string().trim().max(500).optional(),
  }),
};

export const updateClassSchema = {
  params: idParam,
  body: z.object({
    name: z.string().trim().min(2, 'Tên lớp tối thiểu 2 ký tự.').max(100).optional(),
    grade: gradeSchema.optional(),
    academicYear: z.string().trim().min(4, 'Năm học không hợp lệ.').max(20).optional(),
    description: z.string().trim().max(500).optional(),
  }),
};

export const listClassStudentsSchema = {
  params: idParam,
  query: paginationQuerySchema,
};

export const enrollStudentSchema = {
  params: idParam,
  body: z.object({
    studentId: z.string({ required_error: 'Vui lòng chọn học sinh.' }).uuid('Mã học sinh không hợp lệ.'),
  }),
};

export const removeStudentSchema = {
  params: z.object({
    id: z.string().uuid('Mã lớp học không hợp lệ.'),
    studentId: z.string().uuid('Mã học sinh không hợp lệ.'),
  }),
};
