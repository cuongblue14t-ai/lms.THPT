import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { uploadTxtQuizFile } from '../../middleware/upload.js';
import { validate } from '../../middleware/validate.js';
import * as quizzesController from './controller.js';
import {
  courseQuizzesListSchema,
  createQuestionSchema,
  createQuizSchema,
  importQuestionsTxtSchema,
  importQuizFromTxtSchema,
  questionIdSchema,
  quizAttemptsListSchema,
  quizIdSchema,
  submitQuizAttemptSchema,
  updateQuestionSchema,
  updateQuizSchema,
} from './schema.js';

export const courseQuizzesRouter = Router({ mergeParams: true });
courseQuizzesRouter.use(authenticate);
courseQuizzesRouter.get(
  '/',
  authorize('ADMIN', 'TEACHER', 'STUDENT'),
  validate(courseQuizzesListSchema),
  quizzesController.listByCourse,
);
courseQuizzesRouter.post(
  '/',
  authorize('TEACHER'),
  validate(createQuizSchema),
  quizzesController.create,
);
courseQuizzesRouter.post(
  '/import',
  authorize('TEACHER'),
  uploadTxtQuizFile.single('file'),
  validate(importQuizFromTxtSchema),
  quizzesController.createFromTxt,
);

export const quizRouter = Router();
quizRouter.use(authenticate);
quizRouter.get(
  '/:id',
  authorize('ADMIN', 'TEACHER', 'STUDENT'),
  validate(quizIdSchema),
  quizzesController.getById,
);
quizRouter.patch(
  '/:id',
  authorize('TEACHER'),
  validate(updateQuizSchema),
  quizzesController.update,
);
quizRouter.delete(
  '/:id',
  authorize('TEACHER'),
  validate(quizIdSchema),
  quizzesController.remove,
);
quizRouter.post(
  '/:id/questions',
  authorize('TEACHER'),
  validate(createQuestionSchema),
  quizzesController.addQuestion,
);
quizRouter.post(
  '/:id/questions/import',
  authorize('TEACHER'),
  uploadTxtQuizFile.single('file'),
  validate(importQuestionsTxtSchema),
  quizzesController.importQuestions,
);
quizRouter.post(
  '/:id/attempts',
  authorize('STUDENT'),
  validate(quizIdSchema),
  quizzesController.startAttempt,
);
quizRouter.get(
  '/:id/attempts',
  authorize('ADMIN', 'TEACHER', 'STUDENT'),
  validate(quizAttemptsListSchema),
  quizzesController.listAttempts,
);

export const questionRouter = Router();
questionRouter.use(authenticate);
questionRouter.patch(
  '/:id',
  authorize('TEACHER'),
  validate(updateQuestionSchema),
  quizzesController.updateQuestion,
);
questionRouter.delete(
  '/:id',
  authorize('TEACHER'),
  validate(questionIdSchema),
  quizzesController.deleteQuestion,
);

export const quizAttemptRouter = Router();
quizAttemptRouter.use(authenticate);
quizAttemptRouter.post(
  '/:attemptId/submit',
  authorize('STUDENT'),
  validate(submitQuizAttemptSchema),
  quizzesController.submitAttempt,
);
