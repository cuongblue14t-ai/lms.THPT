import fs from 'node:fs';
import { AppError, sendError } from '../utils/response.js';
import { removeUploadedFile } from '../utils/fileStorage.js';

export function notFoundHandler(req, res) {
  return sendError(res, {
    statusCode: 404,
    code: 'NOT_FOUND',
    message: 'Không tìm thấy đường dẫn API yêu cầu.',
  });
}

export function errorHandler(err, req, res, next) {
  if (req.file?.path) {
    fs.promises.unlink(req.file.path).catch(() => {});
  }
  if (req.file?.filename && req._uploadedSubFolder) {
    removeUploadedFile(req._uploadedSubFolder, req.file.filename).catch(() => {});
  }

  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof AppError) {
    return sendError(res, {
      statusCode: err.statusCode,
      code: err.code,
      message: err.message,
    });
  }

  if (err?.name === 'ZodError') {
    const firstIssue = err.issues?.[0]?.message || 'Dữ liệu đầu vào không hợp lệ.';
    return sendError(res, {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: firstIssue,
    });
  }

  if (err?.name === 'MulterError') {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Tệp tải lên vượt quá dung lượng tối đa 10 MB.'
        : 'Tệp tải lên không hợp lệ hoặc vượt quá dung lượng cho phép.';
    return sendError(res, {
      statusCode: 400,
      code: 'UPLOAD_ERROR',
      message,
    });
  }

  // Ẩn chi tiết kỹ thuật Prisma khi trả về client
  if (err?.code === 'P2002') {
    return sendError(res, {
      statusCode: 409,
      code: 'CONFLICT',
      message: 'Dữ liệu đã tồn tại trong hệ thống.',
    });
  }

  if (err?.code === 'P2025') {
    return sendError(res, {
      statusCode: 404,
      code: 'NOT_FOUND',
      message: 'Không tìm thấy bản ghi yêu cầu.',
    });
  }

  if (err?.code === 'P2003') {
    return sendError(res, {
      statusCode: 400,
      code: 'INVALID_REFERENCE',
      message: 'Tham chiếu dữ liệu không hợp lệ.',
    });
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('[ErrorHandler]', err?.stack || err?.message || err);
  }

  return sendError(res, {
    statusCode: 500,
    code: 'INTERNAL_ERROR',
    message: 'Đã xảy ra lỗi máy chủ, vui lòng thử lại sau.',
  });
}
