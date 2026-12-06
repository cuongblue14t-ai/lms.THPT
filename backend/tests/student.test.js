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

describe('Student, Quizzes & Progress Modules API', () => {
  const ts = Date.now();
  const app = createApp();
  const emails = [
    `t.w7.${ts}@lms.edu.vn`,
    `s1.w7.${ts}@lms.edu.vn`,
    `s2.w7.${ts}@lms.edu.vn`,
  ];

  let teacher;
  let student1;
  let student2;
  let tToken;
  let s1Token;
  let s2Token;

  let testClass;
  let testSubject;
  let course;
  let assignmentOpen;
  let assignmentOverdue;
  let quiz;
  let q1;
  let q2;
  let s1SubmissionId;
  let s1StoredFile;

  before(async () => {
    const passwordHash = await hashPassword('StudentTest@123');
    teacher = await prisma.user.create({
      data: {
        email: emails[0],
        passwordHash,
        fullName: 'Giáo Viên Tuần 7',
        role: 'TEACHER',
        teacherProfile: { create: { teacherCode: `GVT7${ts}` } },
      },
    });
    student1 = await prisma.user.create({
      data: {
        email: emails[1],
        passwordHash,
        fullName: 'Học Sinh 1 Tuần 7',
        role: 'STUDENT',
        studentProfile: { create: { studentCode: `HST7A${ts}` } },
      },
    });
    student2 = await prisma.user.create({
      data: {
        email: emails[2],
        passwordHash,
        fullName: 'Học Sinh 2 Tuần 7',
        role: 'STUDENT',
        studentProfile: { create: { studentCode: `HST7B${ts}` } },
      },
    });

    testClass = await prisma.class.create({
      data: { name: `12W7_${String(ts).slice(-4)}`, grade: 12, academicYear: '2026-2027' },
    });
    testSubject = await prisma.subject.create({
      data: { code: `TW7${String(ts).slice(-5)}`, name: 'Hóa học 12' },
    });

    await prisma.classStudent.createMany({
      data: [
        { classId: testClass.id, studentId: student1.id },
        { classId: testClass.id, studentId: student2.id },
      ],
    });

    await prisma.teachingAssignment.create({
      data: {
        teacherId: teacher.id,
        classId: testClass.id,
        subjectId: testSubject.id,
        academicYear: '2026-2027',
      },
    });

    course = await prisma.course.create({
      data: {
        title: 'Hóa học hữu cơ 12',
        classId: testClass.id,
        subjectId: testSubject.id,
        teacherId: teacher.id,
        isPublished: true,
      },
    });

    assignmentOpen = await prisma.assignment.create({
      data: {
        courseId: course.id,
        title: 'Bài tập còn hạn',
        description: 'Giải bài tập este.',
        dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      },
    });
    assignmentOverdue = await prisma.assignment.create({
      data: {
        courseId: course.id,
        title: 'Bài tập quá hạn',
        description: 'Đã hết hạn nộp.',
        dueDate: new Date(Date.now() - 24 * 60 * 60 * 1000),
      },
    });

    tToken = signAccessToken(teacher);
    s1Token = signAccessToken(student1);
    s2Token = signAccessToken(student2);
  });

  after(async () => {
    if (s1StoredFile) {
      const p = resolveSafeUploadPath('submissions', s1StoredFile);
      if (fs.existsSync(p)) fs.unlinkSync(p);
    }
    await prisma.course.deleteMany({ where: { id: course.id } });
    await prisma.teachingAssignment.deleteMany({ where: { classId: testClass.id } });
    await prisma.class.deleteMany({ where: { id: testClass.id } });
    await prisma.subject.deleteMany({ where: { id: testSubject.id } });
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
    await prisma.$disconnect();
  });

  test('Student nộp bài tập trước hạn, bị chặn sau hạn, và học sinh khác không tải được bài nộp (403)', async () => {
    const overdueRes = await request(app)
      .post(`/api/v1/assignments/${assignmentOverdue.id}/submissions`)
      .set('Authorization', `Bearer ${s1Token}`)
      .field('content', 'Nộp muộn');
    assert.equal(overdueRes.status, 400);
    assert.equal(overdueRes.body.error.code, 'ASSIGNMENT_OVERDUE');

    const submitRes = await request(app)
      .post(`/api/v1/assignments/${assignmentOpen.id}/submissions`)
      .set('Authorization', `Bearer ${s1Token}`)
      .field('content', 'Bài làm của học sinh 1')
      .attach('file', Buffer.from('%PDF-1.4 student work'), {
        filename: 'bai-lam.pdf',
        contentType: 'application/pdf',
      });
    assert.equal(submitRes.status, 201);
    s1SubmissionId = submitRes.body.data.id;
    s1StoredFile = submitRes.body.data.storedFileName;

    const mySub = await request(app)
      .get(`/api/v1/assignments/${assignmentOpen.id}/my-submission`)
      .set('Authorization', `Bearer ${s1Token}`);
    assert.equal(mySub.status, 200);
    assert.equal(mySub.body.data.id, s1SubmissionId);

    const s2MySub = await request(app)
      .get(`/api/v1/assignments/${assignmentOpen.id}/my-submission`)
      .set('Authorization', `Bearer ${s2Token}`);
    assert.equal(s2MySub.status, 200);
    assert.equal(s2MySub.body.data, null);

    const s2StealDownload = await request(app)
      .get(`/api/v1/submissions/${s1SubmissionId}/download`)
      .set('Authorization', `Bearer ${s2Token}`);
    assert.equal(s2StealDownload.status, 403);

    const s1DownloadOwn = await request(app)
      .get(`/api/v1/submissions/${s1SubmissionId}/download`)
      .set('Authorization', `Bearer ${s1Token}`);
    assert.equal(s1DownloadOwn.status, 200);

    const teacherRemoveForbidden = await request(app)
      .delete(`/api/v1/assignments/${assignmentOpen.id}/my-submission/file`)
      .set('Authorization', `Bearer ${tToken}`);
    assert.equal(teacherRemoveForbidden.status, 403);

    const removeSubmittedFile = await request(app)
      .delete(`/api/v1/assignments/${assignmentOpen.id}/my-submission/file`)
      .set('Authorization', `Bearer ${s1Token}`);
    assert.equal(removeSubmittedFile.status, 200);
    assert.equal(removeSubmittedFile.body.data.storedFileName, null);
    assert.equal(removeSubmittedFile.body.data.content, 'Bài làm của học sinh 1');
    assert.equal(fs.existsSync(resolveSafeUploadPath('submissions', s1StoredFile)), false);
    s1StoredFile = null;

    const removeMissingFile = await request(app)
      .delete(`/api/v1/assignments/${assignmentOpen.id}/my-submission/file`)
      .set('Authorization', `Bearer ${s1Token}`);
    assert.equal(removeMissingFile.status, 404);

    // Nộp lại chỉ có file (không có text) rồi gỡ file -> xóa luôn bản ghi rỗng
    const s2FileOnly = await request(app)
      .post(`/api/v1/assignments/${assignmentOpen.id}/submissions`)
      .set('Authorization', `Bearer ${s2Token}`)
      .attach('file', Buffer.from('%PDF-1.4 student2 file only'), {
        filename: 's2-work.pdf',
        contentType: 'application/pdf',
      });
    assert.equal(s2FileOnly.status, 201);
    const s2Stored = s2FileOnly.body.data.storedFileName;
    assert.equal(fs.existsSync(resolveSafeUploadPath('submissions', s2Stored)), true);

    const s2RemoveFile = await request(app)
      .delete(`/api/v1/assignments/${assignmentOpen.id}/my-submission/file`)
      .set('Authorization', `Bearer ${s2Token}`);
    assert.equal(s2RemoveFile.status, 200);
    assert.equal(s2RemoveFile.body.data, null);
    assert.equal(fs.existsSync(resolveSafeUploadPath('submissions', s2Stored)), false);
  });

  test('Quizzes: Teacher tạo đề & câu hỏi, Student làm bài không lộ đáp án đúng, tự chấm và chặn quá giờ', async () => {
    const quizRes = await request(app)
      .post(`/api/v1/courses/${course.id}/quizzes`)
      .set('Authorization', `Bearer ${tToken}`)
      .send({
        title: 'Kiểm tra Hóa 12',
        durationMinutes: 10,
        maxScore: 10,
        isPublished: false,
      });
    assert.equal(quizRes.status, 201);
    quiz = quizRes.body.data;

    const emptyPublish = await request(app)
      .patch(`/api/v1/quizzes/${quiz.id}`)
      .set('Authorization', `Bearer ${tToken}`)
      .send({ isPublished: true });
    assert.equal(emptyPublish.status, 400);

    const q1Res = await request(app)
      .post(`/api/v1/quizzes/${quiz.id}/questions`)
      .set('Authorization', `Bearer ${tToken}`)
      .send({
        content: 'Câu 1: Công thức etyl axetat?',
        optionA: 'CH3COOC2H5',
        optionB: 'HCOOCH3',
        optionC: 'C2H5OH',
        optionD: 'CH3COOH',
        correctOption: 'A',
      });
    assert.equal(q1Res.status, 201);
    q1 = q1Res.body.data;

    const q2Res = await request(app)
      .post(`/api/v1/quizzes/${quiz.id}/questions`)
      .set('Authorization', `Bearer ${tToken}`)
      .send({
        content: 'Câu 2: Phản ứng thủy phân este trong môi trường kiềm gọi là gì?',
        optionA: 'Este hóa',
        optionB: 'Xà phòng hóa',
        optionC: 'Trùng hợp',
        optionD: 'Oxi hóa',
        correctOption: 'B',
      });
    assert.equal(q2Res.status, 201);
    q2 = q2Res.body.data;

    const pubRes = await request(app)
      .patch(`/api/v1/quizzes/${quiz.id}`)
      .set('Authorization', `Bearer ${tToken}`)
      .send({ isPublished: true });
    assert.equal(pubRes.status, 200);

    const startRes = await request(app)
      .post(`/api/v1/quizzes/${quiz.id}/attempts`)
      .set('Authorization', `Bearer ${s1Token}`);
    assert.equal(startRes.status, 201);
    assert.equal(startRes.body.data.questions.length, 2);
    assert.equal(JSON.stringify(startRes.body.data.questions).includes('correctOption'), false);

    const attemptId = startRes.body.data.attempt.id;

    // Student 2 không được nộp bài thay Student 1
    const s2SubmitOther = await request(app)
      .post(`/api/v1/quiz-attempts/${attemptId}/submit`)
      .set('Authorization', `Bearer ${s2Token}`)
      .send({ answers: { [q1.id]: 'A', [q2.id]: 'B' } });
    assert.equal(s2SubmitOther.status, 403);

    // Student 1 nộp 1 câu đúng, 1 câu sai -> 5 điểm
    const submitRes = await request(app)
      .post(`/api/v1/quiz-attempts/${attemptId}/submit`)
      .set('Authorization', `Bearer ${s1Token}`)
      .send({ answers: { [q1.id]: 'A', [q2.id]: 'D' } });
    assert.equal(submitRes.status, 200);
    assert.equal(submitRes.body.data.correctCount, 1);
    assert.equal(Number(submitRes.body.data.score), 5);

    // Chặn nộp bài kiểm tra sau khi hết thời gian làm bài
    const lateStart = await request(app)
      .post(`/api/v1/quizzes/${quiz.id}/attempts`)
      .set('Authorization', `Bearer ${s2Token}`);
    const lateAttemptId = lateStart.body.data.attempt.id;
    await prisma.quizAttempt.update({
      where: { id: lateAttemptId },
      data: { startedAt: new Date(Date.now() - 20 * 60 * 1000) },
    });

    const lateSubmit = await request(app)
      .post(`/api/v1/quiz-attempts/${lateAttemptId}/submit`)
      .set('Authorization', `Bearer ${s2Token}`)
      .send({ answers: { [q1.id]: 'A' } });
    assert.equal(lateSubmit.status, 400);
    assert.equal(lateSubmit.body.error.code, 'QUIZ_TIME_EXPIRED');
  });

  test('Progress: Student dashboard/courses progress và Teacher course progress (403/200)', async () => {
    const stuDash = await request(app)
      .get('/api/v1/progress/student/dashboard')
      .set('Authorization', `Bearer ${s1Token}`);
    assert.equal(stuDash.status, 200);
    assert.ok(stuDash.body.data.stats.enrolledCourseCount >= 1);

    const stuCourses = await request(app)
      .get('/api/v1/progress/student/courses?page=1&limit=10')
      .set('Authorization', `Bearer ${s1Token}`);
    assert.equal(stuCourses.status, 200);
    assert.equal(stuCourses.body.data.length, 1);
    assert.equal(stuCourses.body.data[0].submittedAssignments, 1);
    assert.equal(stuCourses.body.data[0].completedQuizzes, 1);

    const stuForbiddenTeacherProg = await request(app)
      .get(`/api/v1/progress/courses/${course.id}/students`)
      .set('Authorization', `Bearer ${s1Token}`);
    assert.equal(stuForbiddenTeacherProg.status, 403);

    const teacherCourseProg = await request(app)
      .get(`/api/v1/progress/courses/${course.id}/students`)
      .set('Authorization', `Bearer ${tToken}`);
    assert.equal(teacherCourseProg.status, 200);
    assert.equal(teacherCourseProg.body.data.length, 2);
  });

  test('Quiz Delete: học sinh xóa bị 403, giáo viên sở hữu xóa thành công 200', async () => {
    const stuDelQuiz = await request(app)
      .delete(`/api/v1/quizzes/${quiz.id}`)
      .set('Authorization', `Bearer ${s1Token}`);
    assert.equal(stuDelQuiz.status, 403);

    const tDelQuiz = await request(app)
      .delete(`/api/v1/quizzes/${quiz.id}`)
      .set('Authorization', `Bearer ${tToken}`);
    assert.equal(tDelQuiz.status, 200);

    const getAfter = await request(app)
      .get(`/api/v1/quizzes/${quiz.id}`)
      .set('Authorization', `Bearer ${tToken}`);
    assert.equal(getAfter.status, 404);
  });

  test('Quiz TXT Import: tạo đề và nhập hàng loạt câu hỏi từ file .txt, chặn định dạng sai/file lạ/403', async () => {
    const validTxt = [
      '\uFEFFCâu 1: Kim loại nào dẫn điện tốt nhất?',
      'A. Đồng',
      'B. Bạc',
      'C. Vàng',
      'D. Nhôm',
      'Đáp án: B',
      '',
      'Câu 2: Công thức của axit axetic là gì?',
      'A) HCOOH',
      'B) C2H5OH',
      '*C) CH3COOH',
      'D) CH3COOCH3',
    ].join('\n');

    const stuDenied = await request(app)
      .post(`/api/v1/courses/${course.id}/quizzes/import`)
      .set('Authorization', `Bearer ${s1Token}`)
      .field('title', 'Đề trái phép')
      .field('durationMinutes', '15')
      .attach('file', Buffer.from(validTxt, 'utf8'), {
        filename: 'quiz.txt',
        contentType: 'text/plain',
      });
    assert.equal(stuDenied.status, 403);

    const badExt = await request(app)
      .post(`/api/v1/courses/${course.id}/quizzes/import`)
      .set('Authorization', `Bearer ${tToken}`)
      .field('title', 'Đề file lạ')
      .field('durationMinutes', '15')
      .attach('file', Buffer.from('<h1>bad</h1>'), {
        filename: 'evil.html',
        contentType: 'text/html',
      });
    assert.equal(badExt.status, 400);

    const invalidTxt = 'Câu 1: Thiếu đáp án D\nA. Một\nB. Hai\nC. Ba\nĐáp án: A';
    const badSyntax = await request(app)
      .post(`/api/v1/courses/${course.id}/quizzes/import`)
      .set('Authorization', `Bearer ${tToken}`)
      .field('title', 'Đề lỗi định dạng')
      .field('durationMinutes', '15')
      .attach('file', Buffer.from(invalidTxt, 'utf8'), {
        filename: 'bad.txt',
        contentType: 'text/plain',
      });
    assert.equal(badSyntax.status, 400);
    assert.equal(badSyntax.body.error.code, 'INVALID_TXT_FORMAT');

    const importCreateRes = await request(app)
      .post(`/api/v1/courses/${course.id}/quizzes/import`)
      .set('Authorization', `Bearer ${tToken}`)
      .field('title', 'Đề nhập từ file TXT')
      .field('durationMinutes', '20')
      .field('maxScore', '10')
      .field('isPublished', 'true')
      .attach('file', Buffer.from(validTxt, 'utf8'), {
        filename: 'bo-cau-hoi.txt',
        contentType: 'text/plain',
      });
    assert.equal(importCreateRes.status, 201);
    assert.equal(importCreateRes.body.data.importedCount, 2);
    const importedQuizId = importCreateRes.body.data.id;

    const appendTxt = '3. Số proton trong nguyên tử Hydro?\nA. 1\nB. 2\nC. 3\nD. 4\nĐáp án đúng: A';
    const appendRes = await request(app)
      .post(`/api/v1/quizzes/${importedQuizId}/questions/import`)
      .set('Authorization', `Bearer ${tToken}`)
      .attach('file', Buffer.from(appendTxt, 'utf8'), {
        filename: 'bo-sung.txt',
        contentType: 'text/plain',
      });
    assert.equal(appendRes.status, 201);
    assert.equal(appendRes.body.data.importedCount, 1);

    const detailRes = await request(app)
      .get(`/api/v1/quizzes/${importedQuizId}`)
      .set('Authorization', `Bearer ${tToken}`);
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.body.data.questions.length, 3);
    assert.equal(detailRes.body.data.questions[1].correctOption, 'C');
    assert.equal(detailRes.body.data.questions[2].correctOption, 'A');

    // Trường hợp thực tế copy từ ChatGPT/Word: có dòng tiêu đề, dòng trống giữa câu hỏi & đáp án, markdown **, đáp án chung dòng và bảng đáp án ở cuối
    const messyCopyPasteTxt = [
      'Dưới đây là bộ câu hỏi Toán 10 chương Mệnh đề:',
      '',
      '**Câu 1.** Phủ định của mệnh đề P là gì?',
      '',
      'A. P   B. Không phải P   C. Q   D. P và Q',
      '',
      '**Câu 5.** Mệnh đề P → Q chỉ sai trong trường hợp nào?',
      'A. P đúng, Q đúng',
      'B. P đúng, Q sai',
      'C. P sai, Q đúng',
      'D. P sai, Q sai',
      '',
      'Đáp án:',
      'Câu 1: B',
      'Câu 5: B',
    ].join('\n');

    const messyRes = await request(app)
      .post(`/api/v1/quizzes/${importedQuizId}/questions/import`)
      .set('Authorization', `Bearer ${tToken}`)
      .send({ rawText: messyCopyPasteTxt });
    assert.equal(messyRes.status, 201);
    assert.equal(messyRes.body.data.importedCount, 2);
    assert.equal(messyRes.body.data.questions[0].correctOption, 'B');
    assert.equal(messyRes.body.data.questions[1].correctOption, 'B');

    await prisma.quiz.delete({ where: { id: importedQuizId } });
  });
});
