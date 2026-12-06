import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';

test('GET /api/health trả về 200 khi kết nối CSDL thành công', async () => {
  const app = createApp({ checkDb: async () => 1 });
  const res = await request(app).get('/api/health');

  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.data.status, 'ok');
  assert.equal(res.body.data.database, 'connected');
});

test('GET /api/health trả về 503 khi mất kết nối CSDL', async () => {
  const app = createApp({
    checkDb: async () => {
      throw new Error('DB down');
    },
  });
  const res = await request(app).get('/api/health');

  assert.equal(res.status, 503);
  assert.equal(res.body.success, false);
  assert.equal(res.body.error.code, 'DB_UNAVAILABLE');
});

test('Đường dẫn không tồn tại trả về 404 theo định dạng chuẩn', async () => {
  const app = createApp({ checkDb: async () => 1 });
  const res = await request(app).get('/api/v1/unknown-endpoint');

  assert.equal(res.status, 404);
  assert.equal(res.body.success, false);
  assert.equal(res.body.error.code, 'NOT_FOUND');
});
