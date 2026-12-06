import { sendSuccess } from '../../utils/response.js';
import * as lessonsService from './service.js';

export async function listByCourse(req, res, next) {
  try {
    const { items, meta } = await lessonsService.listLessonsByCourse(
      req.validated.params.courseId,
      req.validated.query,
      req.user,
    );
    return sendSuccess(res, { data: items, meta });
  } catch (err) {
    return next(err);
  }
}

export async function getById(req, res, next) {
  try {
    const lesson = await lessonsService.getLessonById(req.validated.params.id, req.user);
    return sendSuccess(res, { data: lesson });
  } catch (err) {
    return next(err);
  }
}

export async function create(req, res, next) {
  try {
    const lesson = await lessonsService.createLesson(
      req.validated.params.courseId,
      req.user.id,
      req.body,
    );
    return sendSuccess(res, { statusCode: 201, data: lesson });
  } catch (err) {
    return next(err);
  }
}

export async function update(req, res, next) {
  try {
    const lesson = await lessonsService.updateLesson(
      req.validated.params.id,
      req.user.id,
      req.body,
    );
    return sendSuccess(res, { data: lesson });
  } catch (err) {
    return next(err);
  }
}

export async function remove(req, res, next) {
  try {
    await lessonsService.deleteLesson(req.validated.params.id, req.user.id);
    return sendSuccess(res, { data: { message: 'Đã xóa bài giảng.' } });
  } catch (err) {
    return next(err);
  }
}
