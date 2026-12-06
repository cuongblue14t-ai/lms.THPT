import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { chatRateLimiter } from '../../middleware/rateLimit.js';
import { validate } from '../../middleware/validate.js';
import { createChatController } from './controller.js';
import {
  createSessionSchema,
  listMessagesSchema,
  listSessionsSchema,
  sendMessageSchema,
  sessionIdSchema,
} from './schema.js';

export function createChatRoutes({ callOpenAI, messageRateLimiter = chatRateLimiter } = {}) {
  const router = Router();
  const controller = createChatController({ callOpenAI });

  router.use(authenticate, authorize('STUDENT'));

  router.get('/sessions', validate(listSessionsSchema), controller.listSessions);
  router.post('/sessions', validate(createSessionSchema), controller.createSession);
  router.get('/sessions/:sessionId/messages', validate(listMessagesSchema), controller.listMessages);
  router.post(
    '/sessions/:sessionId/messages',
    validate(sendMessageSchema),
    messageRateLimiter,
    controller.sendMessage,
  );
  router.delete('/sessions/:sessionId', validate(sessionIdSchema), controller.deleteSession);

  return router;
}

export default createChatRoutes();
