import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/pagination.js';

export const studentCoursesProgressSchema = {
  query: paginationQuerySchema,
};

export const courseStudentsProgressSchema = {
  params: z.object({ courseId: z.string().uuid('Mã khóa học không hợp lệ.') }),
  query: paginationQuerySchema,
};
