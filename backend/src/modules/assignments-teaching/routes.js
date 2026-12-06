import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import * as teachingController from './controller.js';
import {
  createTeachingAssignmentSchema,
  listTeachingAssignmentsSchema,
  myTeachingAssignmentsSchema,
  teachingAssignmentIdSchema,
  updateTeachingAssignmentSchema,
} from './schema.js';

const router = Router();

router.use(authenticate);

router.get('/my', authorize('TEACHER'), validate(myTeachingAssignmentsSchema), teachingController.listMine);
router.get('/', authorize('ADMIN'), validate(listTeachingAssignmentsSchema), teachingController.list);
router.post('/', authorize('ADMIN'), validate(createTeachingAssignmentSchema), teachingController.create);
router.patch('/:id', authorize('ADMIN'), validate(updateTeachingAssignmentSchema), teachingController.update);
router.delete('/:id', authorize('ADMIN'), validate(teachingAssignmentIdSchema), teachingController.remove);

export default router;
