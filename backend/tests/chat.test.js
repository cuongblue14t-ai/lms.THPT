import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import 'dotenv/config';
import { prisma } from '../src/config/prisma.js';
import { createApp } from '../src/app.js';
import { createChatRoutes } from '../src/modules/chat/routes.js';
import { STUDY_SYSTEM_PROMPT } from '../src/modules/chat/openaiClient.js';
import { createChatRateLimiter } from '../src/middleware/rateLimit.js';
import { AppError } from '../src/utils/response.js';
import { hashPassword } from '../src/utils/password.js';
import { signAccessToken } from '../src/utils/jwt.js';

describe('AI Chatbot Module API (/api/v1/chat)', () => {
  const ts = Date.now();
  const emails = [
    `s1.w8.${ts}@lms.edu.vn`,
    `s2.w8.${ts}@lms.edu.vn`,
    `t.w8.${ts}@lms.edu.vn`,
  ];

  let s1;
  let s2;
  let teacher;
  let s1Token;
  let s2Token;
  let tToken;
  let session1Id;
  let observedHistorySizes = [];
  let shouldFailMode = null;

  const mockApp = createApp({
    extraRoutes: (expressApp) => {
      expressApp.use(
        '/api/v1/test-chat',
        createChatRoutes({
          callOpenAI: async ({ messages }) => {
            observedHistorySizes.push(messages.length);
            if (shouldFailMode === '429') {
              throw new AppError(503, 'AI_QUOTA_EXCEEDED', 'AI tạm hết hạn mức.');
            }
            if (shouldFailMode === 'timeout') {
              throw new AppError(503, 'AI_TIMEOUT', 'AI phản hồi quá thời gian.');
            }
            return { content: 'Gợi ý học tập: hãy phân tích đề bài từng bước.', tokenCount: 25 };
          },
          messageRateLimiter: createChatRateLimiter({ skipInTest: false }),
        }),
      );
    },
  });

  const realApp = createApp();

  before(async () => {
    const passwordHash = await hashPassword('ChatTest@123');
    s1 = await prisma.user.create({
      data: { email: emails[0], passwordHash, fullName: 'HS Chat 1', role: 'STUDENT' },
    });
    s2 = await prisma.user.create({
      data: { email: emails[1], passwordHash, fullName: 'HS Chat 2', role: 'STUDENT' },
    });
    teacher = await prisma.user.create({
      data: { email: emails[2], passwordHash, fullName: 'GV Chat', role: 'TEACHER' },
    });

    s1Token = signAccessToken(s1);
    s2Token = signAccessToken(s2);
    tToken = signAccessToken(teacher);
  });

  after(async () => {
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
    await prisma.$disconnect();
  });

  test('System prompt tiếng Việt kiểm soát phạm vi học tập và khuyến khích tự suy nghĩ', () => {
    assert.match(STUDY_SYSTEM_PROMPT, /tiếng Việt/i);
    assert.match(STUDY_SYSTEM_PROMPT, /học tập/i);
    assert.match(STUDY_SYSTEM_PROMPT, /từ chối/i);
    assert.match(STUDY_SYSTEM_PROMPT, /gợi mở/i);
  });

  test('Phân quyền chat: Teacher nhận 403, Student khác truy cập phiên nhận 403', async () => {
    const teacherRes = await request(realApp)
      .get('/api/v1/chat/sessions')
      .set('Authorization', `Bearer ${tToken}`);
    assert.equal(teacherRes.status, 403);

    const createRes = await request(mockApp)
      .post('/api/v1/test-chat/sessions')
      .set('Authorization', `Bearer ${s1Token}`)
      .send({});
    assert.equal(createRes.status, 201);
    session1Id = createRes.body.data.id;

    const s2ReadOther = await request(mockApp)
      .get(`/api/v1/test-chat/sessions/${session1Id}/messages`)
      .set('Authorization', `Bearer ${s2Token}`);
    assert.equal(s2ReadOther.status, 403);

    const s2SendOther = await request(mockApp)
      .post(`/api/v1/test-chat/sessions/${session1Id}/messages`)
      .set('Authorization', `Bearer ${s2Token}`)
      .send({ content: 'Hỏi ké' });
    assert.equal(s2SendOther.status, 403);
  });

  test('Validate độ dài câu hỏi > 1000 ký tự và bảo toàn tin nhắn User khi AI lỗi/timeout', async () => {
    const tooLong = await request(mockApp)
      .post(`/api/v1/test-chat/sessions/${session1Id}/messages`)
      .set('Authorization', `Bearer ${s1Token}`)
      .send({ content: 'a'.repeat(1001) });
    assert.equal(tooLong.status, 400);

    shouldFailMode = 'timeout';
    const timeoutRes = await request(mockApp)
      .post(`/api/v1/test-chat/sessions/${session1Id}/messages`)
      .set('Authorization', `Bearer ${s1Token}`)
      .send({ content: 'Câu hỏi khi OpenAI bị timeout' });
    assert.equal(timeoutRes.status, 503);

    shouldFailMode = '429';
    const quotaRes = await request(mockApp)
      .post(`/api/v1/test-chat/sessions/${session1Id}/messages`)
      .set('Authorization', `Bearer ${s1Token}`)
      .send({ content: 'Câu hỏi khi OpenAI báo 429' });
    assert.equal(quotaRes.status, 503);
    shouldFailMode = null;

    const historyRes = await request(mockApp)
      .get(`/api/v1/test-chat/sessions/${session1Id}/messages`)
      .set('Authorization', `Bearer ${s1Token}`);
    assert.equal(historyRes.status, 200);
    assert.equal(historyRes.body.data.length, 2);
    assert.equal(historyRes.body.data[0].content, 'Câu hỏi khi OpenAI bị timeout');
  });

  test('Ngữ cảnh tối đa 10 tin nhắn gần nhất và rate limit 20 câu hỏi/giờ (gửi 25 lượt -> nhận 429)', async () => {
    observedHistorySizes = [];
    // Đã gửi 2 lượt ở test trên (cùng user s1 trong 1h -> còn 18 lượt hợp lệ trước khi chạm 20)
    const statuses = [];
    for (let i = 1; i <= 23; i += 1) {
      const res = await request(mockApp)
        .post(`/api/v1/test-chat/sessions/${session1Id}/messages`)
        .set('Authorization', `Bearer ${s1Token}`)
        .send({ content: `Câu hỏi học tập số ${i}` });
      statuses.push(res.status);
    }

    assert.equal(statuses.slice(0, 18).every((s) => s === 200), true);
    assert.equal(statuses.slice(18).every((s) => s === 429), true);
    assert.equal(Math.max(...observedHistorySizes) <= 10, true);

    const delRes = await request(mockApp)
      .delete(`/api/v1/test-chat/sessions/${session1Id}`)
      .set('Authorization', `Bearer ${s1Token}`);
    assert.equal(delRes.status, 200);
  });
});
