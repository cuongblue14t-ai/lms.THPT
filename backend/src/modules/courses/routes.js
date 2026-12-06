import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import * as coursesController from './controller.js';
import {
  courseIdSchema,
  createCourseSchema,
  listCoursesSchema,
  updateCourseSchema,
} from './schema.js';

const router = Router();

router.use(authenticate);

router.get('/dashboard/teacher', authorize('TEACHER'), coursesController.getTeacherDashboard);
router.get('/', authorize('ADMIN', 'TEACHER', 'STUDENT'), validate(listCoursesSchema), coursesController.list);
router.get('/:id', authorize('ADMIN', 'TEACHER', 'STUDENT'), validate(courseIdSchema), coursesController.getById);
router.post('/', authorize('TEACHER'), validate(createCourseSchema), coursesController.create);
router.patch('/:id', authorize('TEACHER'), validate(updateCourseSchema), coursesController.update);
router.delete('/:id', authorize('TEACHER'), validate(courseIdSchema), coursesController.remove);

export default router;
