import { sendSuccess } from '../../utils/response.js';
import * as teachingService from './service.js';

export async function list(req, res, next) {
  try {
    const { items, meta } = await teachingService.listTeachingAssignments(req.validated.query);
    return sendSuccess(res, { data: items, meta });
  } catch (err) {
    return next(err);
  }
}

export async function listMine(req, res, next) {
  try {
    const { items, meta } = await teachingService.listMyTeachingAssignments(
      req.user.id,
      req.validated.query,
    );
    return sendSuccess(res, { data: items, meta });
  } catch (err) {
    return next(err);
  }
}

export async function create(req, res, next) {
  try {
    const assignment = await teachingService.createTeachingAssignment(req.body);
    return sendSuccess(res, { statusCode: 201, data: assignment });
  } catch (err) {
    return next(err);
  }
}

export async function update(req, res, next) {
  try {
    const assignment = await teachingService.updateTeachingAssignment(
      req.validated.params.id,
      req.validated.body,
    );
    return sendSuccess(res, { data: assignment });
  } catch (err) {
    return next(err);
  }
}

export async function remove(req, res, next) {
  try {
    await teachingService.deleteTeachingAssignment(req.validated.params.id);
    return sendSuccess(res, { data: { message: 'Đã xóa phân công giảng dạy.' } });
  } catch (err) {
    return next(err);
  }
}
