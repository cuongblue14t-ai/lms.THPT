import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/pagination.js';

export const courseQuizzesListSchema = {
  params: z.object({ courseId: z.string().uuid('Mã khóa học không hợp lệ.') }),
  query: paginationQuerySchema,
};

export const quizIdSchema = {
  params: z.object({ id: z.string().uuid('Mã bài kiểm tra không hợp lệ.') }),
};

export const quizAttemptsListSchema = {
  params: z.object({ id: z.string().uuid('Mã bài kiểm tra không hợp lệ.') }),
  query: paginationQuerySchema,
};

export const questionIdSchema = {
  params: z.object({ id: z.string().uuid('Mã câu hỏi không hợp lệ.') }),
};

export const createQuizSchema = {
  params: z.object({ courseId: z.string().uuid('Mã khóa học không hợp lệ.') }),
  body: z.object({
    title: z.string({ required_error: 'Vui lòng nhập tiêu đề bài kiểm tra.' }).trim().min(2, 'Tiêu đề tối thiểu 2 ký tự.').max(200),
    description: z.string().trim().max(2000).optional(),
    durationMinutes: z.coerce.number({ required_error: 'Vui lòng nhập thời lượng làm bài.' }).int().min(1, 'Thời lượng tối thiểu 1 phút.').max(240),
    startTime: z.coerce.date().optional(),
    endTime: z.coerce.date().optional(),
    maxScore: z.coerce.number().min(1).max(100).default(10),
    isPublished: z.boolean().optional(),
  }),
};

export const updateQuizSchema = {
  params: z.object({ id: z.string().uuid('Mã bài kiểm tra không hợp lệ.') }),
  body: z.object({
    title: z.string().trim().min(2).max(200).optional(),
    description: z.string().trim().max(2000).optional(),
    durationMinutes: z.coerce.number().int().min(1).max(240).optional(),
    startTime: z.coerce.date().nullable().optional(),
    endTime: z.coerce.date().nullable().optional(),
    maxScore: z.coerce.number().min(1).max(100).optional(),
    isPublished: z.boolean().optional(),
  }),
};

const optionText = (label) =>
  z.string({ required_error: `Vui lòng nhập đáp án ${label}.` }).trim().min(1, `Đáp án ${label} không được trống.`);

export const createQuestionSchema = {
  params: z.object({ id: z.string().uuid('Mã bài kiểm tra không hợp lệ.') }),
  body: z.object({
    content: z.string({ required_error: 'Vui lòng nhập nội dung câu hỏi.' }).trim().min(1, 'Nội dung câu hỏi không được trống.'),
    optionA: optionText('A'),
    optionB: optionText('B'),
    optionC: optionText('C'),
    optionD: optionText('D'),
    correctOption: z.enum(['A', 'B', 'C', 'D'], { required_error: 'Đáp án đúng phải là A, B, C hoặc D.' }),
    orderIndex: z.coerce.number().int().min(1).optional(),
  }),
};

export const updateQuestionSchema = {
  params: z.object({ id: z.string().uuid('Mã câu hỏi không hợp lệ.') }),
  body: z.object({
    content: z.string().trim().min(1).optional(),
    optionA: z.string().trim().min(1).optional(),
    optionB: z.string().trim().min(1).optional(),
    optionC: z.string().trim().min(1).optional(),
    optionD: z.string().trim().min(1).optional(),
    correctOption: z.enum(['A', 'B', 'C', 'D']).optional(),
    orderIndex: z.coerce.number().int().min(1).optional(),
  }),
};

export const submitQuizAttemptSchema = {
  params: z.object({ attemptId: z.string().uuid('Mã lượt làm bài không hợp lệ.') }),
  body: z.object({
    answers: z.record(z.string().uuid(), z.enum(['A', 'B', 'C', 'D'])).default({}),
  }),
};

export const importQuizFromTxtSchema = {
  params: z.object({ courseId: z.string().uuid('Mã khóa học không hợp lệ.') }),
  body: z.object({
    title: z.string({ required_error: 'Vui lòng nhập tiêu đề bài kiểm tra.' }).trim().min(2, 'Tiêu đề tối thiểu 2 ký tự.').max(200),
    description: z.string().trim().max(2000).optional(),
    durationMinutes: z.coerce.number({ required_error: 'Vui lòng nhập thời lượng làm bài.' }).int().min(1, 'Thời lượng tối thiểu 1 phút.').max(240),
    maxScore: z.coerce.number().min(1).max(100).default(10),
    isPublished: z
      .union([z.boolean(), z.enum(['true', 'false'])])
      .optional()
      .transform((val) => (val === undefined ? undefined : val === true || val === 'true')),
    rawText: z.string().trim().max(500000).optional(),
  }),
};

export const importQuestionsTxtSchema = {
  params: z.object({ id: z.string().uuid('Mã bài kiểm tra không hợp lệ.') }),
  body: z.object({
    rawText: z.string().trim().max(500000).optional(),
  }),
};
