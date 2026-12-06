import { sendSuccess } from '../../utils/response.js';
import * as usersService from './service.js';

export async function getStats(req, res, next) {
  try {
    const data = await usersService.getAdminStats();
    return sendSuccess(res, { data });
  } catch (err) {
    return next(err);
  }
}

export async function list(req, res, next) {
  try {
    const { items, meta } = await usersService.listUsers(req.validated.query);
    return sendSuccess(res, { data: items, meta });
  } catch (err) {
    return next(err);
  }
}

export async function getById(req, res, next) {
  try {
    const user = await usersService.getUserById(req.validated.params.id);
    return sendSuccess(res, { data: user });
  } catch (err) {
    return next(err);
  }
}

export async function create(req, res, next) {
  try {
    const user = await usersService.createUserWithProfile(req.body);
    return sendSuccess(res, { statusCode: 201, data: user });
  } catch (err) {
    return next(err);
  }
}

export async function update(req, res, next) {
  try {
    const user = await usersService.updateUserWithProfile(req.validated.params.id, req.body);
    return sendSuccess(res, { data: user });
  } catch (err) {
    return next(err);
  }
}

export async function updateStatus(req, res, next) {
  try {
    const user = await usersService.updateUserStatus(
      req.validated.params.id,
      req.body.isActive,
      req.user.id,
    );
    return sendSuccess(res, { data: user });
  } catch (err) {
    return next(err);
  }
}

export async function remove(req, res, next) {
  try {
    await usersService.deleteUser(req.validated.params.id, req.user.id);
    return sendSuccess(res, { data: { message: 'Đã xóa tài khoản người dùng.' } });
  } catch (err) {
    return next(err);
  }
}
