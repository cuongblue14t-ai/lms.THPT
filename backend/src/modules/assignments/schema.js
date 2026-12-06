import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/pagination.js';

export const courseAssignmentsListSchema = {
  params: z.object({ courseId: z.string().uuid('Mã khóa học không hợp lệ.') }),
  query: paginationQuerySchema,
};

export const assignmentIdSchema = {
  params: z.object({ id: z.string().uuid('Mã bài tập không hợp lệ.') }),
};

export const submissionIdSchema = {
  params: z.object({ id: z.string().uuid('Mã bài nộp không hợp lệ.') }),
};

export const assignmentSubmissionsListSchema = {
  params: z.object({ id: z.string().uuid('Mã bài tập không hợp lệ.') }),
  query: paginationQuerySchema,
};

export const createAssignmentSchema = {
  params: z.object({ courseId: z.string().uuid('Mã khóa học không hợp lệ.') }),
  body: z.object({
    title: z.string({ required_error: 'Vui lòng nhập tiêu đề bài tập.' }).trim().min(2, 'Tiêu đề tối thiểu 2 ký tự.').max(200),
    description: z.string({ required_error: 'Vui lòng nhập mô tả bài tập.' }).trim().min(1, 'Mô tả bài tập không được trống.'),
    dueDate: z.coerce.date({ required_error: 'Vui lòng chọn hạn nộp.' }).refine(
      (d) => !Number.isNaN(d.getTime()),
      'Hạn nộp không hợp lệ.',
    ),
    maxScore: z.coerce.number().min(1, 'Điểm tối đa phải lớn hơn 0.').max(100).default(10),
  }),
};

export const updateAssignmentSchema = {
  params: z.object({ id: z.string().uuid('Mã bài tập không hợp lệ.') }),
  body: z.object({
    title: z.string().trim().min(2, 'Tiêu đề tối thiểu 2 ký tự.').max(200).optional(),
    description: z.string().trim().min(1, 'Mô tả không được trống.').optional(),
    dueDate: z.coerce.date().refine((d) => !Number.isNaN(d.getTime()), 'Hạn nộp không hợp lệ.').optional(),
    maxScore: z.coerce.number().min(1).max(100).optional(),
  }),
};

export const gradeSubmissionSchema = {
  params: z.object({ id: z.string().uuid('Mã bài nộp không hợp lệ.') }),
  body: z.object({
    score: z.coerce.number({ required_error: 'Vui lòng nhập điểm số.' }).min(0, 'Điểm số không được âm.'),
    feedback: z.string().trim().max(2000).optional(),
  }),
};

export const submitAssignmentBodySchema = z.object({
  content: z.string().trim().max(10000, 'Nội dung bài nộp tối đa 10.000 ký tự.').optional(),
});
