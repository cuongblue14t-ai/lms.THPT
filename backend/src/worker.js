import { httpServerHandler } from 'cloudflare:node';
import { createApp } from './app.js';
import { createHyperdrivePrisma } from './config/prisma.js';
import { runWithRequestContext } from './config/requestContext.js';

const INTERNAL_CTX_HEADER = 'x-lms-worker-ctx';
const pendingRequestContexts = new Map();

const app = createApp({
  requestContextMiddleware(req, res, next) {
    const contextId = req.headers[INTERNAL_CTX_HEADER];
    if (typeof contextId !== 'string' || !pendingRequestContexts.has(contextId)) {
      return next();
    }

    const requestContext = pendingRequestContexts.get(contextId);
    pendingRequestContexts.delete(contextId);
    return runWithRequestContext(requestContext, () => next());
  },
});

const WORKER_HTTP_PORT = 8080;
app.listen(WORKER_HTTP_PORT);

const expressHandler = httpServerHandler({ port: WORKER_HTTP_PORT });

function dispatchExpressHandler(request, env, ctx) {
  if (typeof expressHandler === 'function') {
    return expressHandler(request, env, ctx);
  }
  return expressHandler.fetch(request, env, ctx);
}

export default {
  async fetch(request, env, ctx) {
    const connectionString = env.HYPERDRIVE?.connectionString || env.DATABASE_URL || '';
    if (!connectionString) {
      console.error(
        JSON.stringify({
          level: 'error',
          message: 'Hyperdrive binding or DATABASE_URL is missing in Worker environment',
          path: new URL(request.url).pathname,
        }),
      );
      return Response.json(
        {
          success: false,
          error: {
            code: 'CONFIG_ERROR',
            message: 'Máy chủ chưa được cấu hình kết nối cơ sở dữ liệu.',
          },
        },
        { status: 503 },
      );
    }

    const { prisma, dispose } = createHyperdrivePrisma(connectionString);
    const contextId = crypto.randomUUID();
    pendingRequestContexts.set(contextId, { env, prisma });

    const headers = new Headers(request.headers);
    headers.set(INTERNAL_CTX_HEADER, contextId);
    const proxiedRequest = new Request(request, { headers });

    try {
      return await runWithRequestContext({ env, prisma }, () =>
        dispatchExpressHandler(proxiedRequest, env, ctx),
      );
    } catch (err) {
      console.error(
        JSON.stringify({
          level: 'error',
          message: 'Unhandled Worker request failure',
          error: err instanceof Error ? err.message : String(err),
          path: new URL(request.url).pathname,
        }),
      );
      return Response.json(
        {
          success: false,
          error: {
            code: 'INTERNAL_ERROR',
            message: 'Đã xảy ra lỗi máy chủ, vui lòng thử lại sau.',
          },
        },
        { status: 500 },
      );
    } finally {
      pendingRequestContexts.delete(contextId);
      ctx.waitUntil(dispose());
    }
  },
};
