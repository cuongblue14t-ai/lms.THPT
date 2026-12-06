import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import * as progressController from './controller.js';
import { courseStudentsProgressSchema, studentCoursesProgressSchema } from './schema.js';

const router = Router();

router.use(authenticate);

router.get('/student/dashboard', authorize('STUDENT'), progressController.studentDashboard);
router.get(
  '/student/courses',
  authorize('STUDENT'),
  validate(studentCoursesProgressSchema),
  progressController.studentCourses,
);
router.get(
  '/courses/:courseId/students',
  authorize('TEACHER'),
  validate(courseStudentsProgressSchema),
  progressController.courseStudents,
);

export default router;
