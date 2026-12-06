import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import * as lessonsController from './controller.js';
import {
  courseLessonsListSchema,
  createLessonSchema,
  lessonIdSchema,
  updateLessonSchema,
} from './schema.js';

export const courseLessonsRouter = Router({ mergeParams: true });
courseLessonsRouter.use(authenticate);
courseLessonsRouter.get(
  '/',
  authorize('ADMIN', 'TEACHER', 'STUDENT'),
  validate(courseLessonsListSchema),
  lessonsController.listByCourse,
);
courseLessonsRouter.post(
  '/',
  authorize('TEACHER'),
  validate(createLessonSchema),
  lessonsController.create,
);

export const lessonRouter = Router();
lessonRouter.use(authenticate);
lessonRouter.get(
  '/:id',
  authorize('ADMIN', 'TEACHER', 'STUDENT'),
  validate(lessonIdSchema),
  lessonsController.getById,
);
lessonRouter.patch(
  '/:id',
  authorize('TEACHER'),
  validate(updateLessonSchema),
  lessonsController.update,
);
lessonRouter.delete(
  '/:id',
  authorize('TEACHER'),
  validate(lessonIdSchema),
  lessonsController.remove,
);
