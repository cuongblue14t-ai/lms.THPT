import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import 'dotenv/config';
import { prisma } from '../src/config/prisma.js';
import { createApp } from '../src/app.js';
import { hashPassword } from '../src/utils/password.js';
import { signAccessToken } from '../src/utils/jwt.js';

function assertNoPasswordHash(payload) {
  assert.equal(JSON.stringify(payload).includes('passwordHash'), false);
}

describe('Admin Modules API (users, classes, subjects, teaching-assignments)', () => {
  const ts = Date.now();
  const app = createApp();

  const createdUserEmails = [
    `admin.w5.${ts}@lms.edu.vn`,
    `teacher.w5.${ts}@lms.edu.vn`,
    `student.w5.${ts}@lms.edu.vn`,
    `created.stu.${ts}@lms.edu.vn`,
    `created.tea.${ts}@lms.edu.vn`,
  ];

  let adminUser;
  let teacherUser;
  let studentUser;
  let adminToken;
  let teacherToken;
  let studentToken;

  let createdStudentId;
  let createdTeacherId;
  let createdClassId;
  let createdSubjectId;
  let createdTeachingAssignmentId;

  before(async () => {
    const passwordHash = await hashPassword('AdminTest@123');
    adminUser = await prisma.user.create({
      data: {
        email: createdUserEmails[0],
        passwordHash,
        fullName: 'Admin Tuần 5',
        role: 'ADMIN',
      },
    });
    teacherUser = await prisma.user.create({
      data: {
        email: createdUserEmails[1],
        passwordHash,
        fullName: 'Giáo Viên Tuần 5',
        role: 'TEACHER',
        teacherProfile: { create: { teacherCode: `GVT5${ts}` } },
      },
    });
    studentUser = await prisma.user.create({
      data: {
        email: createdUserEmails[2],
        passwordHash,
        fullName: 'Học Sinh Tuần 5',
        role: 'STUDENT',
        studentProfile: { create: { studentCode: `HST5${ts}` } },
      },
    });

    adminToken = signAccessToken(adminUser);
    teacherToken = signAccessToken(teacherUser);
    studentToken = signAccessToken(studentUser);
  });

  after(async () => {
    if (createdTeachingAssignmentId) {
      await prisma.teachingAssignment.deleteMany({ where: { id: createdTeachingAssignmentId } });
    }
    if (createdClassId) {
      await prisma.class.deleteMany({ where: { id: createdClassId } });
    }
    if (createdSubjectId) {
      await prisma.subject.deleteMany({ where: { id: createdSubjectId } });
    }
    await prisma.user.deleteMany({ where: { email: { in: createdUserEmails } } });
    await prisma.$disconnect();
  });

  test('Dashboard stats và phân quyền Admin (401/403/200)', async () => {
    const noAuth = await request(app).get('/api/v1/users/stats');
    assert.equal(noAuth.status, 401);

    const studentRes = await request(app)
      .get('/api/v1/users/stats')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(studentRes.status, 403);

    const teacherRes = await request(app)
      .get('/api/v1/users/stats')
      .set('Authorization', `Bearer ${teacherToken}`);
    assert.equal(teacherRes.status, 403);

    const adminRes = await request(app)
      .get('/api/v1/users/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminRes.status, 200);
    assert.equal(adminRes.body.success, true);
    assert.ok(adminRes.body.data.totalUsers >= 3);
  });

  test('Users: tạo tài khoản kèm Profile trong transaction, phân trang (giới hạn limit <= 50), khóa/mở khóa', async () => {
    const stuRes = await request(app)
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        email: createdUserEmails[3],
        password: 'Password@123',
        fullName: 'Học Sinh Mới',
        role: 'STUDENT',
        studentProfile: { studentCode: `HSNEW${ts}`, gender: 'Nam' },
      });
    assert.equal(stuRes.status, 201);
    assert.equal(stuRes.body.data.studentProfile.studentCode, `HSNEW${ts}`);
    assertNoPasswordHash(stuRes.body);
    createdStudentId = stuRes.body.data.id;

    const teaRes = await request(app)
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        email: createdUserEmails[4],
        password: 'Password@123',
        fullName: 'Giáo Viên Mới',
        role: 'TEACHER',
        teacherProfile: { teacherCode: `GVNEW${ts}`, specialization: 'Toán học' },
      });
    assert.equal(teaRes.status, 201);
    assert.equal(teaRes.body.data.teacherProfile.teacherCode, `GVNEW${ts}`);
    assertNoPasswordHash(teaRes.body);
    createdTeacherId = teaRes.body.data.id;

    const listRes = await request(app)
      .get('/api/v1/users?page=1&limit=100')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.meta.limit, 50);
    assertNoPasswordHash(listRes.body);

    const selfLockRes = await request(app)
      .patch(`/api/v1/users/${adminUser.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    assert.equal(selfLockRes.status, 400);

    const lockRes = await request(app)
      .patch(`/api/v1/users/${createdStudentId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    assert.equal(lockRes.status, 200);
    assert.equal(lockRes.body.data.isActive, false);

    const unlockRes = await request(app)
      .patch(`/api/v1/users/${createdStudentId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: true });
    assert.equal(unlockRes.status, 200);
    assert.equal(unlockRes.body.data.isActive, true);

    const updateStuRes = await request(app)
      .patch(`/api/v1/users/${createdStudentId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        fullName: 'Học Sinh Đã Sửa',
        studentProfile: {
          studentCode: `HSNEW${ts}`,
          gender: 'Nữ',
          phone: '0901234567',
        },
      });
    assert.equal(updateStuRes.status, 200);
    assert.equal(updateStuRes.body.data.fullName, 'Học Sinh Đã Sửa');
    assert.equal(updateStuRes.body.data.studentProfile.phone, '0901234567');

    const clearStuPhoneRes = await request(app)
      .patch(`/api/v1/users/${createdStudentId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        fullName: 'Học Sinh Đã Sửa',
        studentProfile: { gender: '', phone: '' },
      });
    assert.equal(clearStuPhoneRes.status, 200);
    assert.equal(clearStuPhoneRes.body.data.studentProfile.phone, null);
    assert.equal(clearStuPhoneRes.body.data.studentProfile.gender, null);

    const dupStuCodeRes = await request(app)
      .patch(`/api/v1/users/${createdStudentId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        studentProfile: { studentCode: `HST5${ts}` },
      });
    assert.equal(dupStuCodeRes.status, 409);

    const updateTeaRes = await request(app)
      .patch(`/api/v1/users/${createdTeacherId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        fullName: 'Giáo Viên Đã Sửa',
        teacherProfile: {
          teacherCode: `GVNEW${ts}`,
          specialization: 'Vật lý',
          degree: 'Thạc sĩ',
        },
      });
    assert.equal(updateTeaRes.status, 200);
    assert.equal(updateTeaRes.body.data.teacherProfile.degree, 'Thạc sĩ');
  });

  test('Classes: tạo/sửa lớp, thêm học sinh chống trùng 409, phân trang & quyền Teacher', async () => {
    const classRes = await request(app)
      .post('/api/v1/classes')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: `10T${String(ts).slice(-4)}`,
        grade: 10,
        academicYear: '2026-2027',
      });
    assert.equal(classRes.status, 201);
    createdClassId = classRes.body.data.id;

    const updateClassRes = await request(app)
      .patch(`/api/v1/classes/${createdClassId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: `10S${String(ts).slice(-4)}`,
        grade: 11,
        academicYear: '2026-2027',
        description: 'Đã cập nhật lớp',
      });
    assert.equal(updateClassRes.status, 200);
    assert.equal(updateClassRes.body.data.grade, 11);
    assert.equal(updateClassRes.body.data.description, 'Đã cập nhật lớp');

    const dupClass = await request(app)
      .post('/api/v1/classes')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: updateClassRes.body.data.name,
        grade: 11,
        academicYear: '2026-2027',
      });
    assert.equal(dupClass.status, 409);

    const enrollRes = await request(app)
      .post(`/api/v1/classes/${createdClassId}/students`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ studentId: createdStudentId });
    assert.equal(enrollRes.status, 201);

    const dupEnroll = await request(app)
      .post(`/api/v1/classes/${createdClassId}/students`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ studentId: createdStudentId });
    assert.equal(dupEnroll.status, 409);

    const nonStudentEnroll = await request(app)
      .post(`/api/v1/classes/${createdClassId}/students`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ studentId: createdTeacherId });
    assert.equal(nonStudentEnroll.status, 400);

    const teacherDeniedBeforeAssign = await request(app)
      .get(`/api/v1/classes/${createdClassId}/students`)
      .set('Authorization', `Bearer ${teacherToken}`);
    assert.equal(teacherDeniedBeforeAssign.status, 403);

    const studentsList = await request(app)
      .get(`/api/v1/classes/${createdClassId}/students?page=1&limit=10`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(studentsList.status, 200);
    assert.equal(studentsList.body.data.length, 1);
    assertNoPasswordHash(studentsList.body);
  });

  test('Subjects & TeachingAssignments: tạo môn, phân công chống trùng 409, Teacher /my và phân quyền 403', async () => {
    const code = `M${String(ts).slice(-6)}`;
    const subRes = await request(app)
      .post('/api/v1/subjects')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ code, name: `Môn thử nghiệm ${code}` });
    assert.equal(subRes.status, 201);
    createdSubjectId = subRes.body.data.id;

    const studentCreateSub = await request(app)
      .post('/api/v1/subjects')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ code: `X${code}`, name: 'Không được phép' });
    assert.equal(studentCreateSub.status, 403);

    const assignRes = await request(app)
      .post('/api/v1/teaching-assignments')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        teacherId: teacherUser.id,
        classId: createdClassId,
        subjectId: createdSubjectId,
        academicYear: '2026-2027',
      });
    assert.equal(assignRes.status, 201);
    createdTeachingAssignmentId = assignRes.body.data.id;

    const dupAssign = await request(app)
      .post('/api/v1/teaching-assignments')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        teacherId: createdTeacherId,
        classId: createdClassId,
        subjectId: createdSubjectId,
        academicYear: '2026-2027',
      });
    assert.equal(dupAssign.status, 409);

    const myAssign = await request(app)
      .get('/api/v1/teaching-assignments/my')
      .set('Authorization', `Bearer ${teacherToken}`);
    assert.equal(myAssign.status, 200);
    assert.equal(myAssign.body.data.length, 1);

    const teacherAllowedClassStudents = await request(app)
      .get(`/api/v1/classes/${createdClassId}/students`)
      .set('Authorization', `Bearer ${teacherToken}`);
    assert.equal(teacherAllowedClassStudents.status, 200);

    const forbiddenUpdateAssign = await request(app)
      .patch(`/api/v1/teaching-assignments/${createdTeachingAssignmentId}`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ teacherId: createdTeacherId });
    assert.equal(forbiddenUpdateAssign.status, 403);

    const emptyUpdateAssign = await request(app)
      .patch(`/api/v1/teaching-assignments/${createdTeachingAssignmentId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});
    assert.equal(emptyUpdateAssign.status, 400);

    const missingUpdateAssign = await request(app)
      .patch('/api/v1/teaching-assignments/00000000-0000-4000-8000-000000000000')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ academicYear: '2026-2027' });
    assert.equal(missingUpdateAssign.status, 404);

    const updateAssignRes = await request(app)
      .patch(`/api/v1/teaching-assignments/${createdTeachingAssignmentId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ teacherId: createdTeacherId, academicYear: '2026-2027' });
    assert.equal(updateAssignRes.status, 200);
    assert.equal(updateAssignRes.body.data.teacherId, createdTeacherId);

    const secondAssignRes = await request(app)
      .post('/api/v1/teaching-assignments')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        teacherId: teacherUser.id,
        classId: createdClassId,
        subjectId: createdSubjectId,
        academicYear: '2027-2028',
      });
    assert.equal(secondAssignRes.status, 201);

    const conflictUpdateAssign = await request(app)
      .patch(`/api/v1/teaching-assignments/${createdTeachingAssignmentId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ academicYear: '2027-2028' });
    assert.equal(conflictUpdateAssign.status, 409);

    await request(app)
      .delete(`/api/v1/teaching-assignments/${secondAssignRes.body.data.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    const delAssign = await request(app)
      .delete(`/api/v1/teaching-assignments/${createdTeachingAssignmentId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(delAssign.status, 200);
    createdTeachingAssignmentId = null;

    const removeStu = await request(app)
      .delete(`/api/v1/classes/${createdClassId}/students/${createdStudentId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(removeStu.status, 200);
  });

  test('Delete: xóa tài khoản chưa phát sinh dữ liệu, lớp học và môn học (400/403/409/200)', async () => {
    const selfDel = await request(app)
      .delete(`/api/v1/users/${adminUser.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(selfDel.status, 400);

    const stuDelClass = await request(app)
      .delete(`/api/v1/classes/${createdClassId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(stuDelClass.status, 403);

    const teaDelSub = await request(app)
      .delete(`/api/v1/subjects/${createdSubjectId}`)
      .set('Authorization', `Bearer ${teacherToken}`);
    assert.equal(teaDelSub.status, 403);

    const tempAssign = await prisma.teachingAssignment.create({
      data: {
        teacherId: createdTeacherId,
        classId: createdClassId,
        subjectId: createdSubjectId,
        academicYear: '2026-2027',
      },
    });

    const delUserWithData = await request(app)
      .delete(`/api/v1/users/${createdTeacherId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(delUserWithData.status, 409);

    const delSubInUse = await request(app)
      .delete(`/api/v1/subjects/${createdSubjectId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(delSubInUse.status, 409);

    const tempCourse = await prisma.course.create({
      data: {
        title: `Khóa tạm ${ts}`,
        classId: createdClassId,
        subjectId: createdSubjectId,
        teacherId: createdTeacherId,
      },
    });

    const delClassInUse = await request(app)
      .delete(`/api/v1/classes/${createdClassId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(delClassInUse.status, 409);

    await prisma.course.delete({ where: { id: tempCourse.id } });
    await prisma.teachingAssignment.delete({ where: { id: tempAssign.id } });

    const delStuRes = await request(app)
      .delete(`/api/v1/users/${createdStudentId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(delStuRes.status, 200);

    const delTeaRes = await request(app)
      .delete(`/api/v1/users/${createdTeacherId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(delTeaRes.status, 200);

    const delClassRes = await request(app)
      .delete(`/api/v1/classes/${createdClassId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(delClassRes.status, 200);
    createdClassId = null;

    const delSubRes = await request(app)
      .delete(`/api/v1/subjects/${createdSubjectId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(delSubRes.status, 200);
    createdSubjectId = null;
  });
});
