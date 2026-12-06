import { sendSuccess } from '../../utils/response.js';
import * as progressService from './service.js';

export async function studentDashboard(req, res, next) {
  try {
    const data = await progressService.getStudentDashboard(req.user.id);
    return sendSuccess(res, { data });
  } catch (err) {
    return next(err);
  }
}

export async function studentCourses(req, res, next) {
  try {
    const { items, meta } = await progressService.getStudentCoursesProgress(
      req.user.id,
      req.validated.query,
    );
    return sendSuccess(res, { data: items, meta });
  } catch (err) {
    return next(err);
  }
}

export async function courseStudents(req, res, next) {
  try {
    const { items, meta } = await progressService.getCourseStudentsProgress(
      req.validated.params.courseId,
      req.user.id,
      req.validated.query,
    );
    return sendSuccess(res, { data: items, meta });
  } catch (err) {
    return next(err);
  }
}
