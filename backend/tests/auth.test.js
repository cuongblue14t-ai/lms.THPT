import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import 'dotenv/config';
import { prisma } from '../src/config/prisma.js';
import { env } from '../src/config/env.js';
import { createApp } from '../src/app.js';
import { authenticate } from '../src/middleware/authenticate.js';
import { authorize } from '../src/middleware/authorize.js';
import { hashPassword } from '../src/utils/password.js';
import { sendSuccess } from '../src/utils/response.js';

function assertNoPasswordHash(obj) {
  const serialized = JSON.stringify(obj);
  assert.equal(serialized.includes('passwordHash'), false, 'Response không được chứa passwordHash');
}

describe('Auth & RBAC API (/api/v1/auth)', () => {
  const suffix = Date.now();
  const studentEmail = `test.student.${suffix}@lms.edu.vn`;
  const adminEmail = `test.admin.${suffix}@lms.edu.vn`;
  const lockedEmail = `test.locked.${suffix}@lms.edu.vn`;
  const initialPassword = 'TestPassword@123';
  const changedPassword = 'NewPassword@456';

  let app;
  let adminUser;
  let lockedUser;
  let registeredStudentId;
  let studentToken;
  let adminToken;

  before(async () => {
    app = createApp({
      extraRoutes: (expressApp) => {
        expressApp.get('/api/v1/test-admin-only', authenticate, authorize('ADMIN'), (req, res) =>
          sendSuccess(res, { data: { ok: true, userId: req.user.id } }),
        );
      },
    });

    const passwordHash = await hashPassword(initialPassword);
    adminUser = await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash,
        fullName: 'Admin Kiểm Thử',
        role: 'ADMIN',
        isActive: true,
      },
    });

    lockedUser = await prisma.user.create({
      data: {
        email: lockedEmail,
        passwordHash,
        fullName: 'Tài Khoản Bị Khóa',
        role: 'STUDENT',
        isActive: false,
      },
    });
  });

  after(async () => {
    const emails = [studentEmail, adminEmail, lockedEmail];
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
    await prisma.$disconnect();
  });

  test('POST /api/v1/auth/register tạo tài khoản STUDENT và không trả về passwordHash', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      email: studentEmail,
      password: initialPassword,
      fullName: 'Học Sinh Kiểm Thử',
      role: 'ADMIN',
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.user.role, 'STUDENT');
    assert.ok(res.body.data.user.studentProfile?.studentCode);
    assert.ok(res.body.data.token);
    assertNoPasswordHash(res.body);

    registeredStudentId = res.body.data.user.id;
    studentToken = res.body.data.token;
  });

  test('POST /api/v1/auth/register trùng email trả về 409', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      email: studentEmail,
      password: initialPassword,
      fullName: 'Trùng Email',
    });

    assert.equal(res.status, 409);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'EMAIL_EXISTS');
  });

  test('POST /api/v1/auth/login sai mật khẩu trả về 401 và tài khoản khóa trả về 403', async () => {
    const badRes = await request(app).post('/api/v1/auth/login').send({
      email: studentEmail,
      password: 'WrongPassword123',
    });
    assert.equal(badRes.status, 401);
    assert.equal(badRes.body.success, false);

    const lockedRes = await request(app).post('/api/v1/auth/login').send({
      email: lockedEmail,
      password: initialPassword,
    });
    assert.equal(lockedRes.status, 403);
    assert.equal(lockedRes.body.error.code, 'ACCOUNT_LOCKED');
  });

  test('POST /api/v1/auth/login thành công cho Admin và Student', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: adminEmail,
      password: initialPassword,
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.user.role, 'ADMIN');
    assert.ok(res.body.data.token);
    assertNoPasswordHash(res.body);
    adminToken = res.body.data.token;
  });

  test('GET /api/v1/auth/me hoạt động với token hợp lệ và trả 401 khi thiếu hoặc hết hạn token', async () => {
    const okRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${studentToken}`);

    assert.equal(okRes.status, 200);
    assert.equal(okRes.body.data.id, registeredStudentId);
    assertNoPasswordHash(okRes.body);

    const noTokenRes = await request(app).get('/api/v1/auth/me');
    assert.equal(noTokenRes.status, 401);

    const expiredToken = jwt.sign(
      { sub: registeredStudentId, role: 'STUDENT' },
      env.jwtSecret,
      { expiresIn: -10 },
    );
    const expiredRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);
    assert.equal(expiredRes.status, 401);
    assert.equal(expiredRes.body.error.code, 'TOKEN_INVALID');
  });

  test('Học sinh gọi API của Admin phải nhận 403; Admin gọi thành công 200; token hết hạn nhận 401', async () => {
    const studentForbidden = await request(app)
      .get('/api/v1/test-admin-only')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(studentForbidden.status, 403);
    assert.equal(studentForbidden.body.error.code, 'FORBIDDEN');

    const expiredToken = jwt.sign(
      { sub: adminUser.id, role: 'ADMIN' },
      env.jwtSecret,
      { expiresIn: -5 },
    );
    const expiredUnauthorized = await request(app)
      .get('/api/v1/test-admin-only')
      .set('Authorization', `Bearer ${expiredToken}`);
    assert.equal(expiredUnauthorized.status, 401);

    const adminAllowed = await request(app)
      .get('/api/v1/test-admin-only')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminAllowed.status, 200);
    assert.equal(adminAllowed.body.data.ok, true);
  });

  test('PATCH /api/v1/auth/change-password và POST /api/v1/auth/logout hoạt động đúng', async () => {
    const wrongOldRes = await request(app)
      .patch('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ currentPassword: 'WrongPassword', newPassword: changedPassword });
    assert.equal(wrongOldRes.status, 400);

    const okRes = await request(app)
      .patch('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ currentPassword: initialPassword, newPassword: changedPassword });
    assert.equal(okRes.status, 200);

    const loginNewRes = await request(app).post('/api/v1/auth/login').send({
      email: studentEmail,
      password: changedPassword,
    });
    assert.equal(loginNewRes.status, 200);

    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(logoutRes.status, 200);
  });
});
