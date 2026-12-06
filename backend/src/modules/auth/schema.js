import { z } from 'zod';

const emailSchema = z
  .string({ required_error: 'Vui lòng nhập email.' })
  .trim()
  .min(1, 'Vui lòng nhập email.')
  .email('Địa chỉ email không hợp lệ.')
  .max(255, 'Email không được vượt quá 255 ký tự.');

export const registerSchema = {
  body: z.object({
    email: emailSchema,
    password: z
      .string({ required_error: 'Vui lòng nhập mật khẩu.' })
      .min(8, 'Mật khẩu phải có ít nhất 8 ký tự.')
      .max(100, 'Mật khẩu không được vượt quá 100 ký tự.'),
    fullName: z
      .string({ required_error: 'Vui lòng nhập họ và tên.' })
      .trim()
      .min(2, 'Họ và tên phải có ít nhất 2 ký tự.')
      .max(150, 'Họ và tên không được vượt quá 150 ký tự.'),
    studentCode: z
      .string()
      .trim()
      .min(3, 'Mã học sinh phải có ít nhất 3 ký tự.')
      .max(50, 'Mã học sinh không được vượt quá 50 ký tự.')
      .optional(),
  }),
};

export const loginSchema = {
  body: z.object({
    email: emailSchema,
    password: z
      .string({ required_error: 'Vui lòng nhập mật khẩu.' })
      .min(1, 'Vui lòng nhập mật khẩu.'),
  }),
};

export const changePasswordSchema = {
  body: z
    .object({
      currentPassword: z
        .string({ required_error: 'Vui lòng nhập mật khẩu hiện tại.' })
        .min(1, 'Vui lòng nhập mật khẩu hiện tại.'),
      newPassword: z
        .string({ required_error: 'Vui lòng nhập mật khẩu mới.' })
        .min(8, 'Mật khẩu mới phải có ít nhất 8 ký tự.')
        .max(100, 'Mật khẩu mới không được vượt quá 100 ký tự.'),
    })
    .refine((data) => data.currentPassword !== data.newPassword, {
      message: 'Mật khẩu mới phải khác mật khẩu hiện tại.',
      path: ['newPassword'],
    }),
};
