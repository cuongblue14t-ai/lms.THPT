export class AppError extends Error {
  constructor(statusCode, code, message) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function sendSuccess(res, { statusCode = 200, data = null, meta = undefined } = {}) {
  const payload = { success: true, data };
  if (meta !== undefined) {
    payload.meta = meta;
  }
  return res.status(statusCode).json(payload);
}

export function sendError(res, { statusCode = 500, code = 'INTERNAL_ERROR', message = 'Đã xảy ra lỗi hệ thống.' } = {}) {
  return res.status(statusCode).json({
    success: false,
    error: { code, message },
  });
}
