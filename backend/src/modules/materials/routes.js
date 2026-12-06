import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { uploadMaterialFile } from '../../middleware/upload.js';
import * as materialsController from './controller.js';
import {
  courseIdOnlySchema,
  courseMaterialsListSchema,
  materialIdSchema,
} from './schema.js';

export const courseMaterialsRouter = Router({ mergeParams: true });
courseMaterialsRouter.use(authenticate);
courseMaterialsRouter.get(
  '/',
  authorize('ADMIN', 'TEACHER', 'STUDENT'),
  validate(courseMaterialsListSchema),
  materialsController.listByCourse,
);
courseMaterialsRouter.post(
  '/',
  authorize('TEACHER'),
  validate(courseIdOnlySchema),
  materialsController.checkCourseOwnership,
  uploadMaterialFile.single('file'),
  materialsController.upload,
);

export const materialRouter = Router();
materialRouter.use(authenticate);
materialRouter.get(
  '/:id/download',
  authorize('ADMIN', 'TEACHER', 'STUDENT'),
  validate(materialIdSchema),
  materialsController.download,
);
materialRouter.delete(
  '/:id',
  authorize('TEACHER'),
  validate(materialIdSchema),
  materialsController.remove,
);
