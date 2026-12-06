import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/pagination.js';

export const listTeachingAssignmentsSchema = {
  query: paginationQuerySchema.extend({
    teacherId: z.string().uuid().optional(),
    classId: z.string().uuid().optional(),
    subjectId: z.string().uuid().optional(),
    academicYear: z.string().trim().max(20).optional(),
  }),
};

export const myTeachingAssignmentsSchema = {
  query: paginationQuerySchema,
};

export const createTeachingAssignmentSchema = {
  body: z.object({
    teacherId: z.string({ required_error: 'Vui lòng chọn giáo viên.' }).uuid('Mã giáo viên không hợp lệ.'),
    classId: z.string({ required_error: 'Vui lòng chọn lớp học.' }).uuid('Mã lớp học không hợp lệ.'),
    subjectId: z.string({ required_error: 'Vui lòng chọn môn học.' }).uuid('Mã môn học không hợp lệ.'),
    academicYear: z.string({ required_error: 'Vui lòng nhập năm học.' }).trim().min(4, 'Năm học không hợp lệ.').max(20),
  }),
};

export const teachingAssignmentIdSchema = {
  params: z.object({
    id: z.string().uuid('Mã phân công không hợp lệ.'),
  }),
};

export const updateTeachingAssignmentSchema = {
  params: teachingAssignmentIdSchema.params,
  body: z
    .object({
      teacherId: z.string().uuid('Mã giáo viên không hợp lệ.').optional(),
      classId: z.string().uuid('Mã lớp học không hợp lệ.').optional(),
      subjectId: z.string().uuid('Mã môn học không hợp lệ.').optional(),
      academicYear: z.string().trim().min(4, 'Năm học không hợp lệ.').max(20).optional(),
    })
    .refine(
      (data) =>
        data.teacherId !== undefined ||
        data.classId !== undefined ||
        data.subjectId !== undefined ||
        data.academicYear !== undefined,
      { message: 'Vui lòng cung cấp ít nhất một thông tin cần cập nhật.' },
    ),
};
