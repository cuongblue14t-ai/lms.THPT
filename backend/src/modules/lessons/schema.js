import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/pagination.js';

const httpUrlSchema = z
  .string()
  .trim()
  .max(500, 'Đường dẫn video tối đa 500 ký tự.')
  .refine(
    (val) => !val || /^https?:\/\/.+/i.test(val),
    'Liên kết video phải bắt đầu bằng http:// hoặc https://.',
  )
  .optional();

export const courseLessonsListSchema = {
  params: z.object({ courseId: z.string().uuid('Mã khóa học không hợp lệ.') }),
  query: paginationQuerySchema,
};

export const lessonIdSchema = {
  params: z.object({ id: z.string().uuid('Mã bài giảng không hợp lệ.') }),
};

export const createLessonSchema = {
  params: z.object({ courseId: z.string().uuid('Mã khóa học không hợp lệ.') }),
  body: z.object({
    title: z.string({ required_error: 'Vui lòng nhập tiêu đề bài giảng.' }).trim().min(2, 'Tiêu đề tối thiểu 2 ký tự.').max(200),
    content: z.string({ required_error: 'Vui lòng nhập nội dung bài giảng.' }).trim().min(1, 'Nội dung bài giảng không được trống.'),
    videoUrl: httpUrlSchema,
    orderIndex: z.coerce.number().int().min(1).optional(),
  }),
};

export const updateLessonSchema = {
  params: z.object({ id: z.string().uuid('Mã bài giảng không hợp lệ.') }),
  body: z.object({
    title: z.string().trim().min(2, 'Tiêu đề tối thiểu 2 ký tự.').max(200).optional(),
    content: z.string().trim().min(1, 'Nội dung bài giảng không được trống.').optional(),
    videoUrl: httpUrlSchema,
    orderIndex: z.coerce.number().int().min(1).optional(),
  }),
};
