import { sendSuccess } from '../../utils/response.js';
import * as authService from './service.js';

export async function register(req, res, next) {
  try {
    const result = await authService.registerStudent(req.body);
    return sendSuccess(res, { statusCode: 201, data: result });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const result = await authService.loginUser(req.body);
    return sendSuccess(res, { data: result });
  } catch (err) {
    return next(err);
  }
}

export async function logout(req, res) {
  return sendSuccess(res, {
    data: { message: 'Đăng xuất thành công.' },
  });
}

export async function getMe(req, res, next) {
  try {
    const user = await authService.getCurrentUser(req.user.id);
    return sendSuccess(res, { data: user });
  } catch (err) {
    return next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    await authService.changeUserPassword(req.user.id, req.body);
    return sendSuccess(res, {
      data: { message: 'Đổi mật khẩu thành công.' },
    });
  } catch (err) {
    return next(err);
  }
}
