import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/pagination.js';

export const listCoursesSchema = {
  query: paginationQuerySchema.extend({
    classId: z.string().uuid('Mã lớp không hợp lệ.').optional(),
    subjectId: z.string().uuid('Mã môn học không hợp lệ.').optional(),
  }),
};

export const courseIdSchema = {
  params: z.object({
    id: z.string().uuid('Mã khóa học không hợp lệ.'),
  }),
};

export const createCourseSchema = {
  body: z.object({
    title: z.string({ required_error: 'Vui lòng nhập tên khóa học.' }).trim().min(3, 'Tên khóa học tối thiểu 3 ký tự.').max(200),
    description: z.string().trim().max(2000).optional(),
    classId: z.string({ required_error: 'Vui lòng chọn lớp học.' }).uuid('Mã lớp học không hợp lệ.'),
    subjectId: z.string({ required_error: 'Vui lòng chọn môn học.' }).uuid('Mã môn học không hợp lệ.'),
    isPublished: z.boolean().optional(),
  }),
};

export const updateCourseSchema = {
  params: z.object({
    id: z.string().uuid('Mã khóa học không hợp lệ.'),
  }),
  body: z.object({
    title: z.string().trim().min(3, 'Tên khóa học tối thiểu 3 ký tự.').max(200).optional(),
    description: z.string().trim().max(2000).optional(),
    isPublished: z.boolean().optional(),
  }),
};
