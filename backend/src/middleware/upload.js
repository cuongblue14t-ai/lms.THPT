import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { AppError } from '../utils/response.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_ROOT = path.resolve(__dirname, '../../uploads');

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

const ALLOWED_SUBFOLDERS = new Set(['materials', 'submissions']);

function getUploadDir(subFolder) {
  if (!ALLOWED_SUBFOLDERS.has(subFolder)) {
    throw new Error(`Thư mục upload không hợp lệ: ${subFolder}`);
  }
  const targetDir = path.resolve(UPLOADS_ROOT, subFolder);
  fs.mkdirSync(targetDir, { recursive: true });
  return targetDir;
}

export function isAllowedUploadFile(originalname = '', mimetype = '') {
  const ext = path.extname(String(originalname)).toLowerCase();
  const allowedMimes = ALLOWED_MIME_BY_EXT[ext];
  if (!allowedMimes) return false;
  return allowedMimes.includes(String(mimetype).toLowerCase());
}

export function createUploadMiddleware(subFolder, { maxFileSize = MAX_FILE_SIZE_BYTES } = {}) {
  const targetDir = getUploadDir(subFolder);

  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, targetDir),
    filename: (req, file, cb) => {
      const ext = path.extname(path.basename(file.originalname || '')).toLowerCase();
      cb(null, `${crypto.randomUUID()}${ext}`);
    },
  });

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

  return multer({
    storage,
    fileFilter,
    limits: {
      fileSize: maxFileSize,
      files: 1,
    },
  });
}

export function resolveSafeUploadPath(subFolder, storedFileName) {
  const baseDir = getUploadDir(subFolder);
  if (!storedFileName || typeof storedFileName !== 'string') {
    throw new AppError(400, 'INVALID_FILE_PATH', 'Tên tệp không hợp lệ.');
  }

  const baseName = path.basename(storedFileName);
  if (baseName !== storedFileName || storedFileName.includes('..')) {
    throw new AppError(400, 'INVALID_FILE_PATH', 'Đường dẫn tệp không hợp lệ.');
  }

  const resolved = path.resolve(baseDir, baseName);
  if (!resolved.startsWith(baseDir + path.sep)) {
    throw new AppError(400, 'INVALID_FILE_PATH', 'Đường dẫn tệp không hợp lệ.');
  }
  return resolved;
}

export async function removeUploadedFile(subFolder, storedFileName) {
  if (!storedFileName) return;
  try {
    const filePath = resolveSafeUploadPath(subFolder, storedFileName);
    await fs.promises.unlink(filePath);
  } catch (err) {
    if (err?.code !== 'ENOENT') {
      console.error('[UploadCleanup]', err?.message || err);
    }
  }
}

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
