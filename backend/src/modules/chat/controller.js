import { sendSuccess } from '../../utils/response.js';
import * as chatService from './service.js';

export function createChatController({ callOpenAI } = {}) {
  return {
    async listSessions(req, res, next) {
      try {
        const { items, meta } = await chatService.listSessions(req.user.id, req.validated.query);
        return sendSuccess(res, { data: items, meta });
      } catch (err) {
        return next(err);
      }
    },

    async createSession(req, res, next) {
      try {
        const session = await chatService.createSession(req.user.id, req.body);
        return sendSuccess(res, { statusCode: 201, data: session });
      } catch (err) {
        return next(err);
      }
    },

    async listMessages(req, res, next) {
      try {
        const { items, meta } = await chatService.listMessages(
          req.validated.params.sessionId,
          req.user.id,
          req.validated.query,
        );
        return sendSuccess(res, { data: items, meta });
      } catch (err) {
        return next(err);
      }
    },

    async sendMessage(req, res, next) {
      try {
        const result = await chatService.sendMessage(
          req.validated.params.sessionId,
          req.user.id,
          req.body.content,
          { callOpenAI },
        );
        return sendSuccess(res, { data: result });
      } catch (err) {
        return next(err);
      }
    },

    async deleteSession(req, res, next) {
      try {
        await chatService.deleteSession(req.validated.params.sessionId, req.user.id);
        return sendSuccess(res, { data: { message: 'Đã xóa phiên trò chuyện.' } });
      } catch (err) {
        return next(err);
      }
    },
  };
}
