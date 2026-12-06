import fs from 'node:fs';
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import 'dotenv/config';
import { prisma } from '../src/config/prisma.js';
import { createApp } from '../src/app.js';
import { hashPassword } from '../src/utils/password.js';
import { signAccessToken } from '../src/utils/jwt.js';
import { resolveSafeUploadPath } from '../src/middleware/upload.js';

describe('Teacher Modules API (courses, lessons, materials, assignments)', () => {
  const ts = Date.now();
  const app = createApp();

  const emails = [
    `t1.w6.${ts}@lms.edu.vn`,
    `t2.w6.${ts}@lms.edu.vn`,
    `s1.w6.${ts}@lms.edu.vn`,
    `s2.w6.${ts}@lms.edu.vn`,
  ];

  let teacher1;
  let teacher2;
  let studentInClass;
  let studentOutClass;
  let t1Token;
  let t2Token;
  let s1Token;
  let s2Token;

  let testClass;
  let testSubject;
  let createdCourseId;
  let createdLessonId;
  let createdMaterialId;
  let createdMaterialStoredName;
  let createdAssignmentId;
  let createdSubmissionId;

  before(async () => {
    const passwordHash = await hashPassword('TeacherTest@123');
    teacher1 = await prisma.user.create({
      data: {
        email: emails[0],
        passwordHash,
        fullName: 'Giáo Viên 1 Tuần 6',
        role: 'TEACHER',
        teacherProfile: { create: { teacherCode: `GVT6A${ts}` } },
      },
    });
    teacher2 = await prisma.user.create({
      data: {
        email: emails[1],
        passwordHash,
        fullName: 'Giáo Viên 2 Tuần 6',
        role: 'TEACHER',
        teacherProfile: { create: { teacherCode: `GVT6B${ts}` } },
      },
    });
    studentInClass = await prisma.user.create({
      data: {
        email: emails[2],
        passwordHash,
        fullName: 'Học Sinh Trong Lớp',
        role: 'STUDENT',
        studentProfile: { create: { studentCode: `HST6A${ts}` } },
      },
    });
    studentOutClass = await prisma.user.create({
      data: {
        email: emails[3],
        passwordHash,
        fullName: 'Học Sinh Ngoài Lớp',
        role: 'STUDENT',
        studentProfile: { create: { studentCode: `HST6B${ts}` } },
      },
    });

    testClass = await prisma.class.create({
      data: { name: `11W6_${String(ts).slice(-4)}`, grade: 11, academicYear: '2026-2027' },
    });
    testSubject = await prisma.subject.create({
      data: { code: `TW6${String(ts).slice(-5)}`, name: 'Vật lý nâng cao' },
    });

    await prisma.classStudent.create({
      data: { classId: testClass.id, studentId: studentInClass.id },
    });
    await prisma.teachingAssignment.create({
      data: {
        teacherId: teacher1.id,
        classId: testClass.id,
        subjectId: testSubject.id,
        academicYear: '2026-2027',
      },
    });

    t1Token = signAccessToken(teacher1);
    t2Token = signAccessToken(teacher2);
    s1Token = signAccessToken(studentInClass);
    s2Token = signAccessToken(studentOutClass);
  });

  after(async () => {
    if (createdMaterialStoredName) {
      const p = resolveSafeUploadPath('materials', createdMaterialStoredName);
      if (fs.existsSync(p)) fs.unlinkSync(p);
    }
    if (createdSubmissionId) {
      await prisma.submission.deleteMany({ where: { id: createdSubmissionId } });
    }
    if (createdCourseId) {
      await prisma.course.deleteMany({ where: { id: createdCourseId } });
    }
    await prisma.teachingAssignment.deleteMany({ where: { classId: testClass.id } });
    await prisma.class.deleteMany({ where: { id: testClass.id } });
    await prisma.subject.deleteMany({ where: { id: testSubject.id } });
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
    await prisma.$disconnect();
  });

  test('Courses: Teacher 1 tạo/sửa khóa học được phân công; Teacher 2 không phân công hoặc sửa khóa học khác bị 403', async () => {
    const unauthCreate = await request(app)
      .post('/api/v1/courses')
      .set('Authorization', `Bearer ${t2Token}`)
      .send({
        title: 'Khóa học trái phép',
        classId: testClass.id,
        subjectId: testSubject.id,
      });
    assert.equal(unauthCreate.status, 403);

    const createRes = await request(app)
      .post('/api/v1/courses')
      .set('Authorization', `Bearer ${t1Token}`)
      .send({
        title: 'Vật lý 11 - Chương 1',
        description: 'Dao động cơ học',
        classId: testClass.id,
        subjectId: testSubject.id,
      });
    assert.equal(createRes.status, 201);
    createdCourseId = createRes.body.data.id;

    const t2Edit = await request(app)
      .patch(`/api/v1/courses/${createdCourseId}`)
      .set('Authorization', `Bearer ${t2Token}`)
      .send({ title: 'Sửa trộm' });
    assert.equal(t2Edit.status, 403);

    const t1Edit = await request(app)
      .patch(`/api/v1/courses/${createdCourseId}`)
      .set('Authorization', `Bearer ${t1Token}`)
      .send({ title: 'Vật lý 11 - Chương 1 (Cập nhật)' });
    assert.equal(t1Edit.status, 200);

    const dashRes = await request(app)
      .get('/api/v1/courses/dashboard/teacher')
      .set('Authorization', `Bearer ${t1Token}`);
    assert.equal(dashRes.status, 200);
    assert.ok(dashRes.body.data.stats.courseCount >= 1);

    const stuDeniedDash = await request(app)
      .get('/api/v1/courses/dashboard/teacher')
      .set('Authorization', `Bearer ${s1Token}`);
    assert.equal(stuDeniedDash.status, 403);
  });

  test('Lessons: CRUD bài giảng, chặn URL javascript:, phân quyền Student trong/ngoài lớp', async () => {
    const badUrl = await request(app)
      .post(`/api/v1/courses/${createdCourseId}/lessons`)
      .set('Authorization', `Bearer ${t1Token}`)
      .send({
        title: 'Bài 1',
        content: 'Nội dung',
        videoUrl: 'javascript:alert(1)',
      });
    assert.equal(badUrl.status, 400);

    const createRes = await request(app)
      .post(`/api/v1/courses/${createdCourseId}/lessons`)
      .set('Authorization', `Bearer ${t1Token}`)
      .send({
        title: 'Bài 1: Dao động điều hòa',
        content: 'Nội dung lý thuyết trọng tâm.',
        videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      });
    assert.equal(createRes.status, 201);
    createdLessonId = createRes.body.data.id;

    const s1Read = await request(app)
      .get(`/api/v1/courses/${createdCourseId}/lessons`)
      .set('Authorization', `Bearer ${s1Token}`);
    assert.equal(s1Read.status, 200);
    assert.equal(s1Read.body.data.length, 1);

    const s2Read = await request(app)
      .get(`/api/v1/courses/${createdCourseId}/lessons`)
      .set('Authorization', `Bearer ${s2Token}`);
    assert.equal(s2Read.status, 403);

    const t2Edit = await request(app)
      .patch(`/api/v1/lessons/${createdLessonId}`)
      .set('Authorization', `Bearer ${t2Token}`)
      .send({ title: 'Sửa trái phép' });
    assert.equal(t2Edit.status, 403);

    const t1Edit = await request(app)
      .patch(`/api/v1/lessons/${createdLessonId}`)
      .set('Authorization', `Bearer ${t1Token}`)
      .send({ title: 'Bài 1: Dao động điều hòa (Đã sửa)' });
    assert.equal(t1Edit.status, 200);
  });

  test('Materials: upload kiểm tra định dạng, tải xuống theo quyền lớp, xóa tệp vật lý', async () => {
    const badType = await request(app)
      .post(`/api/v1/courses/${createdCourseId}/materials`)
      .set('Authorization', `Bearer ${t1Token}`)
      .field('title', 'Tệp nguy hiểm')
      .attach('file', Buffer.from('<script>alert(1)</script>'), {
        filename: 'bad.html',
        contentType: 'text/html',
      });
    assert.equal(badType.status, 400);

    const t2Upload = await request(app)
      .post(`/api/v1/courses/${createdCourseId}/materials`)
      .set('Authorization', `Bearer ${t2Token}`)
      .field('title', 'Upload trộm')
      .attach('file', Buffer.from('%PDF-1.4 content'), {
        filename: 'slide.pdf',
        contentType: 'application/pdf',
      });
    assert.equal(t2Upload.status, 403);

    const upRes = await request(app)
      .post(`/api/v1/courses/${createdCourseId}/materials`)
      .set('Authorization', `Bearer ${t1Token}`)
      .field('title', 'Đề cương Chương 1')
      .field('lessonId', createdLessonId)
      .attach('file', Buffer.from('%PDF-1.4 lecture material'), {
        filename: 'de-cuong.pdf',
        contentType: 'application/pdf',
      });
    assert.equal(upRes.status, 201);
    createdMaterialId = upRes.body.data.id;
    createdMaterialStoredName = upRes.body.data.storedFileName;

    const s1Download = await request(app)
      .get(`/api/v1/materials/${createdMaterialId}/download`)
      .set('Authorization', `Bearer ${s1Token}`);
    assert.equal(s1Download.status, 200);

    const s2Download = await request(app)
      .get(`/api/v1/materials/${createdMaterialId}/download`)
      .set('Authorization', `Bearer ${s2Token}`);
    assert.equal(s2Download.status, 403);

    const t2Delete = await request(app)
      .delete(`/api/v1/materials/${createdMaterialId}`)
      .set('Authorization', `Bearer ${t2Token}`);
    assert.equal(t2Delete.status, 403);

    const t1Delete = await request(app)
      .delete(`/api/v1/materials/${createdMaterialId}`)
      .set('Authorization', `Bearer ${t1Token}`);
    assert.equal(t1Delete.status, 200);
    assert.equal(fs.existsSync(resolveSafeUploadPath('materials', createdMaterialStoredName)), false);
    createdMaterialStoredName = null;
  });

  test('Assignments & Grading: tạo bài tập, xem bài nộp và chấm điểm (403/400/200)', async () => {
    const assignRes = await request(app)
      .post(`/api/v1/courses/${createdCourseId}/assignments`)
      .set('Authorization', `Bearer ${t1Token}`)
      .send({
        title: 'Bài tập Chương 1',
        description: 'Giải 5 bài tập trang 12.',
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        maxScore: 10,
      });
    assert.equal(assignRes.status, 201);
    createdAssignmentId = assignRes.body.data.id;

    const sub = await prisma.submission.create({
      data: {
        assignmentId: createdAssignmentId,
        studentId: studentInClass.id,
        content: 'Em nộp bài làm chương 1.',
      },
    });
    createdSubmissionId = sub.id;

    const stuViewList = await request(app)
      .get(`/api/v1/assignments/${createdAssignmentId}/submissions`)
      .set('Authorization', `Bearer ${s1Token}`);
    assert.equal(stuViewList.status, 403);

    const t1ViewList = await request(app)
      .get(`/api/v1/assignments/${createdAssignmentId}/submissions`)
      .set('Authorization', `Bearer ${t1Token}`);
    assert.equal(t1ViewList.status, 200);
    assert.equal(t1ViewList.body.data.length, 1);

    const t2Grade = await request(app)
      .patch(`/api/v1/submissions/${createdSubmissionId}/grade`)
      .set('Authorization', `Bearer ${t2Token}`)
      .send({ score: 9 });
    assert.equal(t2Grade.status, 403);

    const overScore = await request(app)
      .patch(`/api/v1/submissions/${createdSubmissionId}/grade`)
      .set('Authorization', `Bearer ${t1Token}`)
      .send({ score: 15 });
    assert.equal(overScore.status, 400);

    const okGrade = await request(app)
      .patch(`/api/v1/submissions/${createdSubmissionId}/grade`)
      .set('Authorization', `Bearer ${t1Token}`)
      .send({ score: 9.25, feedback: 'Làm bài tốt.' });
    assert.equal(okGrade.status, 200);
    assert.equal(Number(okGrade.body.data.score), 9.25);

    const delLesson = await request(app)
      .delete(`/api/v1/lessons/${createdLessonId}`)
      .set('Authorization', `Bearer ${t1Token}`);
    assert.equal(delLesson.status, 200);
  });

  test('Courses Delete: kiểm tra phân quyền 403 và xóa khóa học kèm tệp đính kèm vật lý', async () => {
    const upRes = await request(app)
      .post(`/api/v1/courses/${createdCourseId}/materials`)
      .set('Authorization', `Bearer ${t1Token}`)
      .field('title', 'Tài liệu theo khóa học sẽ xóa')
      .attach('file', Buffer.from('%PDF-1.4 cascade cleanup'), {
        filename: 'cascade-cleanup.pdf',
        contentType: 'application/pdf',
      });
    assert.equal(upRes.status, 201);
    const storedName = upRes.body.data.storedFileName;
    assert.equal(fs.existsSync(resolveSafeUploadPath('materials', storedName)), true);

    const t2Delete = await request(app)
      .delete(`/api/v1/courses/${createdCourseId}`)
      .set('Authorization', `Bearer ${t2Token}`);
    assert.equal(t2Delete.status, 403);

    const s1Delete = await request(app)
      .delete(`/api/v1/courses/${createdCourseId}`)
      .set('Authorization', `Bearer ${s1Token}`);
    assert.equal(s1Delete.status, 403);

    const t1Delete = await request(app)
      .delete(`/api/v1/courses/${createdCourseId}`)
      .set('Authorization', `Bearer ${t1Token}`);
    assert.equal(t1Delete.status, 200);
    assert.equal(fs.existsSync(resolveSafeUploadPath('materials', storedName)), false);
    createdCourseId = null;
    createdSubmissionId = null;
  });
});
