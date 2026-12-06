import { sendSuccess } from '../../utils/response.js';
import * as classesService from './service.js';

export async function list(req, res, next) {
  try {
    const { items, meta } = await classesService.listClasses(req.validated.query);
    return sendSuccess(res, { data: items, meta });
  } catch (err) {
    return next(err);
  }
}

export async function getById(req, res, next) {
  try {
    const cls = await classesService.getClassById(req.validated.params.id);
    return sendSuccess(res, { data: cls });
  } catch (err) {
    return next(err);
  }
}

export async function create(req, res, next) {
  try {
    const cls = await classesService.createClass(req.body);
    return sendSuccess(res, { statusCode: 201, data: cls });
  } catch (err) {
    return next(err);
  }
}

export async function update(req, res, next) {
  try {
    const cls = await classesService.updateClass(req.validated.params.id, req.body);
    return sendSuccess(res, { data: cls });
  } catch (err) {
    return next(err);
  }
}

export async function listStudents(req, res, next) {
  try {
    const { items, meta } = await classesService.listClassStudents(
      req.validated.params.id,
      req.validated.query,
      req.user,
    );
    return sendSuccess(res, { data: items, meta });
  } catch (err) {
    return next(err);
  }
}

export async function enrollStudent(req, res, next) {
  try {
    const enrollment = await classesService.enrollStudent(
      req.validated.params.id,
      req.body.studentId,
    );
    return sendSuccess(res, { statusCode: 201, data: enrollment });
  } catch (err) {
    return next(err);
  }
}

export async function removeStudent(req, res, next) {
  try {
    await classesService.removeStudent(
      req.validated.params.id,
      req.validated.params.studentId,
    );
    return sendSuccess(res, { data: { message: 'Đã gỡ học sinh khỏi lớp.' } });
  } catch (err) {
    return next(err);
  }
}

export async function remove(req, res, next) {
  try {
    await classesService.deleteClass(req.validated.params.id);
    return sendSuccess(res, { data: { message: 'Đã xóa lớp học.' } });
  } catch (err) {
    return next(err);
  }
}
