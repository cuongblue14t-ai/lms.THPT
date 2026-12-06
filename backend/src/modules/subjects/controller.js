import { sendSuccess } from '../../utils/response.js';
import * as subjectsService from './service.js';

export async function list(req, res, next) {
  try {
    const { items, meta } = await subjectsService.listSubjects(req.validated.query);
    return sendSuccess(res, { data: items, meta });
  } catch (err) {
    return next(err);
  }
}

export async function create(req, res, next) {
  try {
    const subject = await subjectsService.createSubject(req.body);
    return sendSuccess(res, { statusCode: 201, data: subject });
  } catch (err) {
    return next(err);
  }
}

export async function update(req, res, next) {
  try {
    const subject = await subjectsService.updateSubject(req.validated.params.id, req.body);
    return sendSuccess(res, { data: subject });
  } catch (err) {
    return next(err);
  }
}

export async function remove(req, res, next) {
  try {
    await subjectsService.deleteSubject(req.validated.params.id);
    return sendSuccess(res, { data: { message: 'Đã xóa môn học.' } });
  } catch (err) {
    return next(err);
  }
}
