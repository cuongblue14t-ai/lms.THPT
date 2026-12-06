import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import 'dotenv/config';
import { hashPassword, verifyPassword } from '../src/utils/password.js';
import { signAccessToken, verifyAccessToken } from '../src/utils/jwt.js';
import { runWithRequestContext } from '../src/config/requestContext.js';
import {
  getDownloadFilePayload,
  isSupabaseStorageEnabled,
  removeUploadedFile,
  saveUploadedFile,
} from '../src/utils/fileStorage.js';

describe('Cloudflare Workers Compatibility Adapters', () => {
  test('PBKDF2 password hashing & constant-time verification', async () => {
    const hash = await hashPassword('LmsDemo@2026');
    assert.match(hash, /^pbkdf2\$sha256\$100000\$[0-9a-f]{32}\$[0-9a-f]{64}$/);

    assert.equal(await verifyPassword('LmsDemo@2026', hash), true);
    assert.equal(await verifyPassword('WrongPass@2026', hash), false);
    assert.equal(await verifyPassword('LmsDemo@2026', 'invalid-hash'), false);
    assert.equal(await verifyPassword(null, hash), false);
  });

  test('Web-crypto/node:crypto HS256 JWT interoperates with jsonwebtoken', () => {
    const sampleUser = { id: 'user-worker-1', role: 'TEACHER' };
    const token = signAccessToken(sampleUser);

    const decodedCustom = verifyAccessToken(token);
    assert.equal(decodedCustom.sub, 'user-worker-1');
    assert.equal(decodedCustom.role, 'TEACHER');

    const decodedStandard = jwt.verify(token, process.env.JWT_SECRET);
    assert.equal(decodedStandard.sub, 'user-worker-1');
    assert.equal(decodedStandard.role, 'TEACHER');

    const tampered = `${token.slice(0, -2)}ab`;
    assert.throws(() => verifyAccessToken(tampered));

    const expired = jwt.sign(sampleUser, process.env.JWT_SECRET, { expiresIn: -5 });
    assert.throws(() => verifyAccessToken(expired));
  });

  test('Supabase Storage fileStorage uploads, streams, handles 404, and deletes in Worker context', async () => {
    const calls = [];
    const originalFetch = globalThis.fetch;

    globalThis.fetch = async (url, options = {}) => {
      calls.push({ url: String(url), method: options.method || 'GET', headers: options.headers || {} });

      if (options.method === 'POST') {
        return new Response(JSON.stringify({ Key: 'lms-files/materials/mock.pdf' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (options.method === 'GET') {
        if (String(url).includes('missing.pdf')) {
          return new Response(JSON.stringify({ statusCode: '404', error: 'not_found' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response('%PDF-1.4 remote stream', {
          status: 200,
          headers: {
            'Content-Type': 'application/pdf',
            'Content-Length': '22',
          },
        });
      }

      if (options.method === 'DELETE') {
        return new Response('', { status: 200 });
      }

      return new Response('', { status: 404 });
    };

    try {
      const workerEnv = {
        SUPABASE_URL: 'https://demo-project.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY: 'service-role-test-key',
        SUPABASE_STORAGE_BUCKET: 'lms-files',
      };

      await runWithRequestContext({ env: workerEnv }, async () => {
        assert.equal(isSupabaseStorageEnabled(), true);

        const saved = await saveUploadedFile('materials', {
          originalname: 'bai-giang.pdf',
          mimetype: 'application/pdf',
          buffer: Buffer.from('%PDF-1.4 test'),
        });
        assert.match(saved.storedFileName, /^[0-9a-f-]{36}\.pdf$/);
        assert.equal(calls[0].method, 'POST');
        assert.match(calls[0].url, /\/storage\/v1\/object\/lms-files\/materials\/.*\.pdf$/);

        const payload = await getDownloadFilePayload('materials', saved.storedFileName, 'bài giảng.pdf');
        assert.equal(payload.mode, 'stream');
        assert.equal(payload.contentType, 'application/pdf');
        await payload.response.arrayBuffer();

        await assert.rejects(
          () => getDownloadFilePayload('materials', 'missing.pdf', 'missing.pdf'),
          (err) => err?.statusCode === 404 && err?.code === 'FILE_NOT_FOUND',
        );

        await removeUploadedFile('materials', saved.storedFileName);
        assert.equal(calls.at(-1).method, 'DELETE');
        assert.equal(calls.at(-1).headers.Authorization, 'Bearer service-role-test-key');
      });

      calls.length = 0;
      const sbSecretEnv = {
        SUPABASE_URL: 'https://demo-project.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_test_opaque_key',
        SUPABASE_STORAGE_BUCKET: 'lms-files',
      };

      await runWithRequestContext({ env: sbSecretEnv }, async () => {
        await saveUploadedFile('submissions', {
          originalname: 'bai-nop.pdf',
          mimetype: 'application/pdf',
          buffer: Buffer.from('%PDF-1.4 student work'),
        });
        assert.equal(calls[0].headers.apikey, 'sb_secret_test_opaque_key');
        assert.equal(calls[0].headers.Authorization, undefined);
      });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
