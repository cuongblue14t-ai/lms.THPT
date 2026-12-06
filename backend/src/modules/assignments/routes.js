import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { uploadSubmissionFile } from '../../middleware/upload.js';
import * as assignmentsController from './controller.js';
import {
  assignmentIdSchema,
  assignmentSubmissionsListSchema,
  courseAssignmentsListSchema,
  createAssignmentSchema,
  gradeSubmissionSchema,
  submissionIdSchema,
  updateAssignmentSchema,
} from './schema.js';

export const courseAssignmentsRouter = Router({ mergeParams: true });
courseAssignmentsRouter.use(authenticate);
courseAssignmentsRouter.get(
  '/',
  authorize('ADMIN', 'TEACHER', 'STUDENT'),
  validate(courseAssignmentsListSchema),
  assignmentsController.listByCourse,
);
courseAssignmentsRouter.post(
  '/',
  authorize('TEACHER'),
  validate(createAssignmentSchema),
  assignmentsController.create,
);

export const assignmentRouter = Router();
assignmentRouter.use(authenticate);
assignmentRouter.get(
  '/:id',
  authorize('ADMIN', 'TEACHER', 'STUDENT'),
  validate(assignmentIdSchema),
  assignmentsController.getById,
);
assignmentRouter.patch(
  '/:id',
  authorize('TEACHER'),
  validate(updateAssignmentSchema),
  assignmentsController.update,
);
assignmentRouter.delete(
  '/:id',
  authorize('TEACHER'),
  validate(assignmentIdSchema),
  assignmentsController.remove,
);
assignmentRouter.get(
  '/:id/submissions',
  authorize('TEACHER'),
  validate(assignmentSubmissionsListSchema),
  assignmentsController.listSubmissions,
);
assignmentRouter.get(
  '/:id/my-submission',
  authorize('STUDENT'),
  validate(assignmentIdSchema),
  assignmentsController.getMySubmission,
);
assignmentRouter.post(
  '/:id/submissions',
  authorize('STUDENT'),
  validate(assignmentIdSchema),
  assignmentsController.checkCanSubmit,
  uploadSubmissionFile.single('file'),
  assignmentsController.submit,
);
assignmentRouter.delete(
  '/:id/my-submission/file',
  authorize('STUDENT'),
  validate(assignmentIdSchema),
  assignmentsController.removeMySubmissionFile,
);

export const submissionRouter = Router();
submissionRouter.use(authenticate);
submissionRouter.get(
  '/:id/download',
  authorize('ADMIN', 'TEACHER', 'STUDENT'),
  validate(submissionIdSchema),
  assignmentsController.downloadSubmission,
);
submissionRouter.patch(
  '/:id/grade',
  authorize('TEACHER'),
  validate(gradeSubmissionSchema),
  assignmentsController.grade,
);
