import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import * as subjectsController from './controller.js';
import {
  createSubjectSchema,
  listSubjectsSchema,
  subjectIdSchema,
  updateSubjectSchema,
} from './schema.js';

const router = Router();

router.use(authenticate);

router.get('/', authorize('ADMIN', 'TEACHER'), validate(listSubjectsSchema), subjectsController.list);
router.post('/', authorize('ADMIN'), validate(createSubjectSchema), subjectsController.create);
router.patch('/:id', authorize('ADMIN'), validate(updateSubjectSchema), subjectsController.update);
router.delete('/:id', authorize('ADMIN'), validate(subjectIdSchema), subjectsController.remove);

export default router;
