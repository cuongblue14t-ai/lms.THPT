import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import * as usersController from './controller.js';
import {
  createUserSchema,
  listUsersSchema,
  updateUserSchema,
  updateUserStatusSchema,
  userIdSchema,
} from './schema.js';

const router = Router();

router.use(authenticate, authorize('ADMIN'));

router.get('/stats', usersController.getStats);
router.get('/', validate(listUsersSchema), usersController.list);
router.get('/:id', validate(userIdSchema), usersController.getById);
router.post('/', validate(createUserSchema), usersController.create);
router.patch('/:id', validate(updateUserSchema), usersController.update);
router.patch('/:id/status', validate(updateUserStatusSchema), usersController.updateStatus);
router.delete('/:id', validate(userIdSchema), usersController.remove);

export default router;
