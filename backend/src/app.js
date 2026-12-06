import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { sendSuccess, sendError } from './utils/response.js';
import { apiRateLimiter } from './middleware/rateLimit.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import authRoutes from './modules/auth/routes.js';
import usersRoutes from './modules/users/routes.js';
import classesRoutes from './modules/classes/routes.js';
import subjectsRoutes from './modules/subjects/routes.js';
import teachingAssignmentsRoutes from './modules/assignments-teaching/routes.js';
import coursesRoutes from './modules/courses/routes.js';
import { courseLessonsRouter, lessonRouter } from './modules/lessons/routes.js';
import { courseMaterialsRouter, materialRouter } from './modules/materials/routes.js';
import {
  assignmentRouter,
  courseAssignmentsRouter,
  submissionRouter,
} from './modules/assignments/routes.js';
import {
  courseQuizzesRouter,
  questionRouter,
  quizAttemptRouter,
  quizRouter,
} from './modules/quizzes/routes.js';
import progressRoutes from './modules/progress/routes.js';
import chatRoutes from './modules/chat/routes.js';

export function createApp({
  checkDb = () => prisma.$queryRaw`SELECT 1`,
  requestContextMiddleware = null,
  extraRoutes = null,
} = {}) {
  const app = express();

  if (typeof requestContextMiddleware === 'function') {
    app.use(requestContextMiddleware);
  }

  // Cần trust proxy = 1 khi chạy sau reverse proxy (Render/Railway/Cloudflare) để rate-limit đọc đúng IP client
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.corsOrigins.includes('*') || env.corsOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: false,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use('/api', apiRateLimiter);

  app.get('/api/health', async (req, res) => {
    try {
      await checkDb();
      return sendSuccess(res, {
        data: {
          status: 'ok',
          database: 'connected',
          timestamp: new Date().toISOString(),
        },
      });
    } catch {
      return sendError(res, {
        statusCode: 503,
        code: 'DB_UNAVAILABLE',
        message: 'Không thể kết nối cơ sở dữ liệu.',
      });
    }
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/users', usersRoutes);
  app.use('/api/v1/classes', classesRoutes);
  app.use('/api/v1/subjects', subjectsRoutes);
  app.use('/api/v1/teaching-assignments', teachingAssignmentsRoutes);
  app.use('/api/v1/courses/:courseId/lessons', courseLessonsRouter);
  app.use('/api/v1/courses/:courseId/materials', courseMaterialsRouter);
  app.use('/api/v1/courses/:courseId/assignments', courseAssignmentsRouter);
  app.use('/api/v1/courses/:courseId/quizzes', courseQuizzesRouter);
  app.use('/api/v1/courses', coursesRoutes);
  app.use('/api/v1/lessons', lessonRouter);
  app.use('/api/v1/materials', materialRouter);
  app.use('/api/v1/assignments', assignmentRouter);
  app.use('/api/v1/submissions', submissionRouter);
  app.use('/api/v1/quizzes', quizRouter);
  app.use('/api/v1/questions', questionRouter);
  app.use('/api/v1/quiz-attempts', quizAttemptRouter);
  app.use('/api/v1/progress', progressRoutes);
  app.use('/api/v1/chat', chatRoutes);

  if (typeof extraRoutes === 'function') {
    extraRoutes(app);
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
