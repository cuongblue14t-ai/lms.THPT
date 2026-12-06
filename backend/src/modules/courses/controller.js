import { sendSuccess } from '../../utils/response.js';
import * as coursesService from './service.js';

export async function getTeacherDashboard(req, res, next) {
  try {
    const data = await coursesService.getTeacherDashboard(req.user.id);
    return sendSuccess(res, { data });
  } catch (err) {
    return next(err);
  }
}

export async function list(req, res, next) {
  try {
    const { items, meta } = await coursesService.listCourses(req.validated.query, req.user);
    return sendSuccess(res, { data: items, meta });
  } catch (err) {
    return next(err);
  }
}

export async function getById(req, res, next) {
  try {
    const course = await coursesService.getCourseDetail(req.validated.params.id, req.user);
    return sendSuccess(res, { data: course });
  } catch (err) {
    return next(err);
  }
}

export async function create(req, res, next) {
  try {
    const course = await coursesService.createCourse(req.user.id, req.body);
    return sendSuccess(res, { statusCode: 201, data: course });
  } catch (err) {
    return next(err);
  }
}

export async function update(req, res, next) {
  try {
    const course = await coursesService.updateCourse(
      req.validated.params.id,
      req.user.id,
      req.body,
    );
    return sendSuccess(res, { data: course });
  } catch (err) {
    return next(err);
  }
}

export async function remove(req, res, next) {
  try {
    await coursesService.deleteCourse(req.validated.params.id, req.user.id);
    return sendSuccess(res, { data: { message: 'Đã xóa khóa học.' } });
  } catch (err) {
    return next(err);
  }
}
