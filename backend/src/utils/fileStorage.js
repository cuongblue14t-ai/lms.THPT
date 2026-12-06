import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { env } from '../config/env.js';
import { AppError } from './response.js';

const UPLOADS_ROOT = import.meta.url
  ? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../uploads')
  : '/tmp/uploads';

export const ALLOWED_SUBFOLDERS = new Set(['materials', 'submissions']);

export function isSupabaseStorageEnabled() {
  return Boolean(env.supabaseUrl && env.supabaseServiceRoleKey);
}

function assertSafeSubFolder(subFolder) {
  if (!ALLOWED_SUBFOLDERS.has(subFolder)) {
    throw new AppError(400, 'INVALID_FILE_PATH', `Thư mục upload không hợp lệ: ${subFolder}`);
  }
}

export function resolveSafeUploadPath(subFolder, storedFileName) {
  assertSafeSubFolder(subFolder);

  if (!storedFileName || typeof storedFileName !== 'string') {
    throw new AppError(400, 'INVALID_FILE_PATH', 'Tên tệp không hợp lệ.');
  }

  const baseName = path.basename(storedFileName);
  if (
    baseName !== storedFileName ||
    storedFileName.includes('..') ||
    storedFileName.includes('/') ||
    storedFileName.includes('\\')
  ) {
    throw new AppError(400, 'INVALID_FILE_PATH', 'Đường dẫn tệp không hợp lệ.');
  }

  const baseDir = path.resolve(UPLOADS_ROOT, subFolder);
  const resolved = path.resolve(baseDir, baseName);
  if (!resolved.startsWith(baseDir + path.sep)) {
    throw new AppError(400, 'INVALID_FILE_PATH', 'Đường dẫn tệp không hợp lệ.');
  }

  return resolved;
}

function buildSupabaseObjectUrl(subFolder, storedFileName) {
  assertSafeSubFolder(subFolder);
  resolveSafeUploadPath(subFolder, storedFileName);
  const bucket = encodeURIComponent(env.supabaseStorageBucket);
  const key = encodeURIComponent(storedFileName);
  return `${env.supabaseUrl}/storage/v1/object/${bucket}/${subFolder}/${key}`;
}

function buildSupabaseAuthHeaders(extraHeaders = {}) {
  const key = env.supabaseServiceRoleKey;
  const headers = {
    apikey: key,
    ...extraHeaders,
  };
  // Supabase Secret Keys (sb_secret_...) không phải JWT nên chỉ gửi qua header apikey;
  // nếu đưa vào Authorization: Bearer sẽ bị gateway báo lỗi "Invalid Compact JWS".
  if (key && !key.startsWith('sb_secret_')) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}

function encodeContentDisposition(fileName) {
  const cleanName = String(fileName || 'download')
    .replace(/[\r\n"]/g, '_')
    .trim() || 'download';
  const asciiFallback = cleanName.replace(/[^\x20-\x7E]/g, '_') || 'download';
  const encodedUtf8 = encodeURIComponent(cleanName);
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodedUtf8}`;
}

/**
 * Lưu tệp từ bộ nhớ tạm lên Supabase Storage (khi cấu hình) hoặc ổ đĩa cục bộ (dev/test).
 */
export async function saveUploadedFile(subFolder, file) {
  assertSafeSubFolder(subFolder);
  if (!file || !file.buffer) {
    throw new AppError(400, 'FILE_REQUIRED', 'Tệp tải lên không hợp lệ.');
  }

  const ext = path.extname(path.basename(file.originalname || '')).toLowerCase();
  const storedFileName = `${crypto.randomUUID()}${ext}`;

  if (isSupabaseStorageEnabled()) {
    const bodyBytes = new Uint8Array(
      file.buffer.buffer,
      file.buffer.byteOffset,
      file.buffer.byteLength,
    );
    const response = await fetch(buildSupabaseObjectUrl(subFolder, storedFileName), {
      method: 'POST',
      headers: buildSupabaseAuthHeaders({
        'Content-Type': file.mimetype || 'application/octet-stream',
        'x-upsert': 'true',
      }),
      body: bodyBytes,
    });

    if (!response.ok) {
      throw new AppError(
        502,
        'STORAGE_UPLOAD_FAILED',
        'Không thể lưu tệp lên Supabase Storage. Vui lòng kiểm tra bucket và thử lại.',
      );
    }

    return { storedFileName };
  }

  const targetPath = resolveSafeUploadPath(subFolder, storedFileName);
  await fs.promises.mkdir(path.dirname(targetPath), { recursive: true });
  await fs.promises.writeFile(targetPath, file.buffer);
  return { storedFileName };
}

/**
 * Lấy thông tin tải tệp theo chế độ lưu trữ (stream từ Supabase Storage hoặc tệp đĩa cục bộ).
 */
export async function getDownloadFilePayload(subFolder, storedFileName, downloadName) {
  const fileName = downloadName || storedFileName;

  if (isSupabaseStorageEnabled()) {
    const response = await fetch(buildSupabaseObjectUrl(subFolder, storedFileName), {
      method: 'GET',
      headers: buildSupabaseAuthHeaders(),
    });

    if (response.status === 404 || response.status === 400) {
      throw new AppError(404, 'FILE_NOT_FOUND', 'Tệp không còn tồn tại trên hệ thống lưu trữ.');
    }
    if (!response.ok || !response.body) {
      throw new AppError(
        502,
        'STORAGE_DOWNLOAD_FAILED',
        'Không thể tải tệp từ Supabase Storage lúc này.',
      );
    }

    return {
      mode: 'stream',
      response,
      contentType: response.headers.get('content-type') || 'application/octet-stream',
      contentLength: response.headers.get('content-length'),
      fileName,
    };
  }

  const filePath = resolveSafeUploadPath(subFolder, storedFileName);
  if (!fs.existsSync(filePath)) {
    throw new AppError(404, 'FILE_NOT_FOUND', 'Tệp không còn tồn tại trên máy chủ.');
  }

  return { mode: 'disk', filePath, fileName };
}

/**
 * Gửi tệp về client qua Express (hỗ trợ cả file cục bộ và stream từ Supabase Storage).
 */
export function sendDownloadPayload(res, payload) {
  if (payload.mode === 'disk') {
    return res.download(payload.filePath, payload.fileName);
  }

  res.status(200);
  res.setHeader('Content-Type', payload.contentType || 'application/octet-stream');
  res.setHeader('Content-Disposition', encodeContentDisposition(payload.fileName));
  if (payload.contentLength) {
    res.setHeader('Content-Length', payload.contentLength);
  }

  const readable = Readable.fromWeb(payload.response.body);
  readable.on('error', () => {
    if (!res.headersSent) {
      res.status(502).end();
    } else {
      res.destroy();
    }
  });
  return readable.pipe(res);
}

/**
 * Xóa tệp đã lưu ở Supabase Storage hoặc thư mục cục bộ khi gỡ tệp / xóa bản ghi.
 */
export async function removeUploadedFile(subFolder, storedFileName) {
  if (!storedFileName) return;

  try {
    if (isSupabaseStorageEnabled()) {
      const response = await fetch(buildSupabaseObjectUrl(subFolder, storedFileName), {
        method: 'DELETE',
        headers: buildSupabaseAuthHeaders(),
      });
      if (!response.ok && response.status !== 404 && response.status !== 400) {
        console.error('[UploadCleanup]', `Supabase Storage DELETE failed: ${response.status}`);
      }
      return;
    }

    const filePath = resolveSafeUploadPath(subFolder, storedFileName);
    await fs.promises.unlink(filePath);
  } catch (err) {
    if (err?.code !== 'ENOENT') {
      console.error('[UploadCleanup]', err?.message || err);
    }
  }
}
