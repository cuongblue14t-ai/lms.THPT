import fs from 'node:fs';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import {
  createUploadMiddleware,
  removeUploadedFile,
  resolveSafeUploadPath,
} from '../src/middleware/upload.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

describe('Upload Middleware & Security (multer 2.x)', () => {
  const createdStoredNames = [];

  const testApp = express();
  const smallUpload = createUploadMiddleware('materials', { maxFileSize: 1024 });
  testApp.post('/test-upload', smallUpload.single('file'), (req, res) => {
    if (req.file?.filename) createdStoredNames.push(req.file.filename);
    res.status(201).json({
      success: true,
      data: {
        filename: req.file?.filename,
        originalname: req.file?.originalname,
        mimetype: req.file?.mimetype,
        size: req.file?.size,
      },
    });
  });
  testApp.use(errorHandler);

  after(async () => {
    await Promise.all(createdStoredNames.map((name) => removeUploadedFile('materials', name)));
  });

  test('Chấp nhận file PDF hợp lệ và đổi tên sang UUID để chống Path Traversal', async () => {
    const res = await request(testApp)
      .post('/test-upload')
      .attach('file', Buffer.from('%PDF-1.4 test content'), {
        filename: '../../evil-path.pdf',
        contentType: 'application/pdf',
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.match(res.body.data.filename, /^[0-9a-f-]{36}\.pdf$/);
    const savedPath = resolveSafeUploadPath('materials', res.body.data.filename);
    assert.equal(fs.existsSync(savedPath), true);
  });

  test('Từ chối định dạng nguy hiểm (.exe, .html) với mã 400 INVALID_FILE_TYPE', async () => {
    const res = await request(testApp)
      .post('/test-upload')
      .attach('file', Buffer.from('<script>alert(1)</script>'), {
        filename: 'payload.html',
        contentType: 'text/html',
      });

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'INVALID_FILE_TYPE');
  });

  test('Từ chối file giả mạo phần mở rộng .pdf nhưng MIME type sai', async () => {
    const res = await request(testApp)
      .post('/test-upload')
      .attach('file', Buffer.from('MZ executable'), {
        filename: 'fake.pdf',
        contentType: 'application/x-msdownload',
      });

    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'INVALID_FILE_TYPE');
  });

  test('Từ chối file vượt quá giới hạn dung lượng với mã 400 UPLOAD_ERROR', async () => {
    const res = await request(testApp)
      .post('/test-upload')
      .attach('file', Buffer.alloc(2048, 'a'), {
        filename: 'large.pdf',
        contentType: 'application/pdf',
      });

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'UPLOAD_ERROR');
  });

  test('resolveSafeUploadPath chặn đường dẫn chứa .. hoặc ký tự phân tách thư mục', () => {
    assert.throws(() => resolveSafeUploadPath('materials', '../secret.txt'));
    assert.throws(() => resolveSafeUploadPath('materials', 'sub/file.pdf'));
    const valid = resolveSafeUploadPath('materials', 'sample.pdf');
    assert.equal(path.basename(valid), 'sample.pdf');
  });
});
