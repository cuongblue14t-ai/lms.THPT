import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/pagination.js';

export const courseMaterialsListSchema = {
  params: z.object({ courseId: z.string().uuid('Mã khóa học không hợp lệ.') }),
  query: paginationQuerySchema,
};

export const courseIdOnlySchema = {
  params: z.object({ courseId: z.string().uuid('Mã khóa học không hợp lệ.') }),
};

export const materialIdSchema = {
  params: z.object({ id: z.string().uuid('Mã tài liệu không hợp lệ.') }),
};

export const createMaterialBodySchema = z.object({
  title: z.string({ required_error: 'Vui lòng nhập tên tài liệu.' }).trim().min(2, 'Tên tài liệu tối thiểu 2 ký tự.').max(200),
  lessonId: z.string().uuid('Mã bài giảng không hợp lệ.').optional(),
});
