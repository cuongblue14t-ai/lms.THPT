import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/pagination.js';

export const listSessionsSchema = {
  query: paginationQuerySchema,
};

export const createSessionSchema = {
  body: z.object({
    title: z.string().trim().min(1, 'Tiêu đề không được trống.').max(200, 'Tiêu đề tối đa 200 ký tự.').optional(),
    courseId: z.string().uuid('Mã khóa học không hợp lệ.').optional(),
  }),
};

export const sessionIdSchema = {
  params: z.object({
    sessionId: z.string().uuid('Mã phiên trò chuyện không hợp lệ.'),
  }),
};

export const listMessagesSchema = {
  params: z.object({
    sessionId: z.string().uuid('Mã phiên trò chuyện không hợp lệ.'),
  }),
  query: paginationQuerySchema,
};

export const sendMessageSchema = {
  params: z.object({
    sessionId: z.string().uuid('Mã phiên trò chuyện không hợp lệ.'),
  }),
  body: z.object({
    content: z
      .string({ required_error: 'Vui lòng nhập câu hỏi.' })
      .trim()
      .min(1, 'Vui lòng nhập nội dung câu hỏi.')
      .max(1000, 'Câu hỏi không được vượt quá 1000 ký tự.'),
  }),
};
