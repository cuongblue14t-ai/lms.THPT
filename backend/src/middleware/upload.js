import path from 'node:path';
import multer from 'multer';
import { AppError } from '../utils/response.js';
import {
  ALLOWED_SUBFOLDERS,
  removeUploadedFile,
  resolveSafeUploadPath,
  saveUploadedFile,
} from '../utils/fileStorage.js';

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_MIME_BY_EXT = {
  '.pdf': ['application/pdf'],
  '.doc': ['application/msword'],
  '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  '.ppt': ['application/vnd.ms-powerpoint'],
  '.pptx': ['application/vnd.openxmlformats-officedocument.presentationml.presentation'],
  '.xls': ['application/vnd.ms-excel'],
  '.xlsx': ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  '.txt': ['text/plain'],
  '.png': ['image/png'],
  '.jpg': ['image/jpeg'],
  '.jpeg': ['image/jpeg'],
  '.zip': ['application/zip', 'application/x-zip-compressed', 'multipart/x-zip'],
};

export function isAllowedUploadFile(originalname = '', mimetype = '') {
  const ext = path.extname(String(originalname)).toLowerCase();
  const allowedMimes = ALLOWED_MIME_BY_EXT[ext];
  if (!allowedMimes) return false;
  return allowedMimes.includes(String(mimetype).toLowerCase());
}

/**
 * Tạo middleware upload dùng memoryStorage rồi lưu qua fileStorage (Supabase Storage hoặc đĩa cục bộ),
 * tránh gọi I/O đồng bộ ở global scope để tương thích Cloudflare Workers.
 */
export function createUploadMiddleware(subFolder, { maxFileSize = MAX_FILE_SIZE_BYTES } = {}) {
  if (!ALLOWED_SUBFOLDERS.has(subFolder)) {
    throw new Error(`Thư mục upload không hợp lệ: ${subFolder}`);
  }

  const fileFilter = (req, file, cb) => {
    if (!isAllowedUploadFile(file.originalname, file.mimetype)) {
      return cb(
        new AppError(
          400,
          'INVALID_FILE_TYPE',
          'Định dạng tệp không được hỗ trợ. Chỉ chấp nhận PDF, Office, TXT, PNG, JPG hoặc ZIP.',
        ),
      );
    }
    return cb(null, true);
  };

  const uploader = multer({
    storage: multer.memoryStorage(),
    fileFilter,
    limits: {
      fileSize: maxFileSize,
      files: 1,
    },
  });

  return {
    single(fieldName) {
      const parseSingle = uploader.single(fieldName);
      return (req, res, next) => {
        parseSingle(req, res, async (err) => {
          if (err) return next(err);
          if (!req.file) return next();

          try {
            const { storedFileName } = await saveUploadedFile(subFolder, req.file);
            req.file.filename = storedFileName;
            req._uploadedSubFolder = subFolder;
            return next();
          } catch (saveErr) {
            return next(saveErr);
          }
        });
      };
    },
  };
}

export { resolveSafeUploadPath, removeUploadedFile };

export const uploadMaterialFile = createUploadMiddleware('materials');
export const uploadSubmissionFile = createUploadMiddleware('submissions');

export const uploadTxtQuizFile = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(path.basename(file.originalname || '')).toLowerCase();
    const mime = String(file.mimetype || '').toLowerCase();
    const isTxtMime = mime === 'text/plain' || mime === '';
    if (ext !== '.txt' || !isTxtMime) {
      return cb(
        new AppError(
          400,
          'INVALID_FILE_TYPE',
          'Chỉ hỗ trợ tệp câu hỏi định dạng .txt (text/plain, mã hóa UTF-8).',
        ),
      );
    }
    return cb(null, true);
  },
});
