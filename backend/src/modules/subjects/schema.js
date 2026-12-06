import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/pagination.js';

export const listSubjectsSchema = {
  query: paginationQuerySchema,
};

export const createSubjectSchema = {
  body: z.object({
    code: z.string({ required_error: 'Vui lòng nhập mã môn học.' }).trim().min(2, 'Mã môn tối thiểu 2 ký tự.').max(30),
    name: z.string({ required_error: 'Vui lòng nhập tên môn học.' }).trim().min(2, 'Tên môn tối thiểu 2 ký tự.').max(150),
    description: z.string().trim().max(500).optional(),
  }),
};

const idParam = z.object({
  id: z.string().uuid('Mã định danh môn học không hợp lệ.'),
});

export const subjectIdSchema = {
  params: idParam,
};

export const updateSubjectSchema = {
  params: idParam,
  body: z.object({
    code: z.string().trim().min(2, 'Mã môn tối thiểu 2 ký tự.').max(30).optional(),
    name: z.string().trim().min(2, 'Tên môn tối thiểu 2 ký tự.').max(150).optional(),
    description: z.string().trim().max(500).optional(),
  }),
};
