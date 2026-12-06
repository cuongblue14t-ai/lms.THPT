import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import * as classesController from './controller.js';
import {
  classIdSchema,
  createClassSchema,
  enrollStudentSchema,
  listClassesSchema,
  listClassStudentsSchema,
  removeStudentSchema,
  updateClassSchema,
} from './schema.js';

const router = Router();

router.use(authenticate);

router.get('/', authorize('ADMIN', 'TEACHER'), validate(listClassesSchema), classesController.list);
router.get('/:id', authorize('ADMIN', 'TEACHER'), validate(classIdSchema), classesController.getById);
router.post('/', authorize('ADMIN'), validate(createClassSchema), classesController.create);
router.patch('/:id', authorize('ADMIN'), validate(updateClassSchema), classesController.update);
router.delete('/:id', authorize('ADMIN'), validate(classIdSchema), classesController.remove);

router.get('/:id/students', authorize('ADMIN', 'TEACHER'), validate(listClassStudentsSchema), classesController.listStudents);
router.post('/:id/students', authorize('ADMIN'), validate(enrollStudentSchema), classesController.enrollStudent);
router.delete('/:id/students/:studentId', authorize('ADMIN'), validate(removeStudentSchema), classesController.removeStudent);

export default router;
