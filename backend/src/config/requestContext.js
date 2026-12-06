import { AsyncLocalStorage } from 'node:async_hooks';

const requestContextStorage = new AsyncLocalStorage();

/**
 * Chạy callback trong ngữ cảnh request (dùng cho Cloudflare Workers để truyền env/Prisma per-request).
 */
export function runWithRequestContext(context, callback) {
  return requestContextStorage.run(context, callback);
}

/**
 * Lấy ngữ cảnh request hiện tại nếu đang chạy trong Worker isolate, ngược lại trả null.
 */
export function getRequestContext() {
  return requestContextStorage.getStore() || null;
}
