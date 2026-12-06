import 'dotenv/config';
import { fakerVI as faker } from '@faker-js/faker';
import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/utils/password.js';

const prisma = new PrismaClient();
const DEMO_SEED_PASSWORD = process.env.SEED_DEMO_PASSWORD || 'LmsDemo@2026';

/**
 * Tạo UUID v4 xác định theo loại thực thể và số thứ tự để seed chạy lại nhiều lần không trùng.
 */
function deterministicUuid(groupHex, index) {
  const group = String(groupHex).padStart(4, '0').slice(0, 4);
  const seq = String(index).padStart(12, '0').slice(0, 12);
  return `10000000-${group}-4000-8000-${seq}`;
}

async function seedUsersAndProfiles(passwordHash) {
  const adminId = deterministicUuid('0001', 1);
  await prisma.user.upsert({
    where: { email: 'admin@lms.edu.vn' },
    update: { fullName: 'Quản trị viên Hệ thống', role: 'ADMIN', isActive: true, passwordHash },
    create: {
      id: adminId,
      email: 'admin@lms.edu.vn',
      passwordHash,
      fullName: 'Quản trị viên Hệ thống',
      role: 'ADMIN',
      isActive: true,
    },
  });

  const teacherIds = [];
  const specializations = ['Toán học', 'Vật lý', 'Hóa học', 'Ngữ văn', 'Tiếng Anh', 'Tin học'];
  const degrees = ['Cử nhân', 'Thạc sĩ'];

  for (let i = 1; i <= 20; i += 1) {
    const id = deterministicUuid('0002', i);
    const email = `teacher${String(i).padStart(2, '0')}@lms.edu.vn`;
    const fullName = faker.person.fullName();
    await prisma.user.upsert({
      where: { email },
      update: { role: 'TEACHER', isActive: true, passwordHash },
      create: {
        id,
        email,
        passwordHash,
        fullName,
        role: 'TEACHER',
        isActive: true,
      },
    });

    const teacherCode = `GV2026${String(i).padStart(3, '0')}`;
    await prisma.teacherProfile.upsert({
      where: { userId: id },
      update: {},
      create: {
        id: deterministicUuid('0003', i),
        userId: id,
        teacherCode,
        specialization: specializations[(i - 1) % specializations.length],
        degree: degrees[i % degrees.length],
        phone: `09${String(10000000 + i).slice(0, 8)}`,
        bio: `Giáo viên bộ môn ${specializations[(i - 1) % specializations.length]} tại trường THPT.`,
      },
    });
    teacherIds.push(id);
  }

  const studentIds = [];
  for (let i = 1; i <= 100; i += 1) {
    const id = deterministicUuid('0004', i);
    const email = `student${String(i).padStart(3, '0')}@lms.edu.vn`;
    const fullName = faker.person.fullName();
    await prisma.user.upsert({
      where: { email },
      update: { role: 'STUDENT', isActive: true, passwordHash },
      create: {
        id,
        email,
        passwordHash,
        fullName,
        role: 'STUDENT',
        isActive: true,
      },
    });

    const studentCode = `HS2026${String(i).padStart(4, '0')}`;
    await prisma.studentProfile.upsert({
      where: { userId: id },
      update: {},
      create: {
        id: deterministicUuid('0005', i),
        userId: id,
        studentCode,
        dateOfBirth: new Date(2009 + (i % 3), (i % 12), ((i % 27) + 1)),
        gender: i % 2 === 0 ? 'Nữ' : 'Nam',
        phone: `03${String(20000000 + i).slice(0, 8)}`,
        address: faker.location.streetAddress(),
        parentPhone: `09${String(80000000 + i).slice(0, 8)}`,
      },
    });
    studentIds.push(id);
  }

  return { adminId, teacherIds, studentIds };
}

async function seedClassesAndSubjects(teacherIds, studentIds) {
  const classConfigs = [
    { name: '10A1', grade: 10 },
    { name: '10A2', grade: 10 },
    { name: '11A1', grade: 11 },
    { name: '11A2', grade: 11 },
    { name: '12A1', grade: 12 },
  ];
  const academicYear = '2026-2027';
  const classIds = [];

  for (let i = 0; i < classConfigs.length; i += 1) {
    const cls = classConfigs[i];
    const id = deterministicUuid('0006', i + 1);
    await prisma.class.upsert({
      where: { name_academicYear: { name: cls.name, academicYear } },
      update: { grade: cls.grade },
      create: {
        id,
        name: cls.name,
        grade: cls.grade,
        academicYear,
        description: `Lớp ${cls.name} năm học ${academicYear}`,
      },
    });
    classIds.push(id);
  }

  // Phân bố 100 học sinh vào 5 lớp (20 học sinh/lớp)
  for (let i = 0; i < studentIds.length; i += 1) {
    const classId = classIds[Math.floor(i / 20)];
    const studentId = studentIds[i];
    await prisma.classStudent.upsert({
      where: { classId_studentId: { classId, studentId } },
      update: {},
      create: {
        id: deterministicUuid('0007', i + 1),
        classId,
        studentId,
      },
    });
  }

  const subjectConfigs = [
    { code: 'TOAN', name: 'Toán học' },
    { code: 'LY', name: 'Vật lý' },
    { code: 'HOA', name: 'Hóa học' },
    { code: 'VAN', name: 'Ngữ văn' },
    { code: 'ANH', name: 'Tiếng Anh' },
    { code: 'TIN', name: 'Tin học' },
  ];
  const subjectIds = [];

  for (let i = 0; i < subjectConfigs.length; i += 1) {
    const sub = subjectConfigs[i];
    const id = deterministicUuid('0008', i + 1);
    await prisma.subject.upsert({
      where: { code: sub.code },
      update: { name: sub.name },
      create: {
        id,
        code: sub.code,
        name: sub.name,
        description: `Môn ${sub.name} chương trình THPT`,
      },
    });
    subjectIds.push({ id, ...sub });
  }

  // Tạo 10 phân công giảng dạy cho 10 khóa học
  const assignments = [];
  for (let i = 0; i < 10; i += 1) {
    const classId = classIds[i % classIds.length];
    const subject = subjectIds[i % subjectIds.length];
    const teacherId = teacherIds[i % teacherIds.length];
    const id = deterministicUuid('0009', i + 1);

    await prisma.teachingAssignment.upsert({
      where: {
        classId_subjectId_academicYear: {
          classId,
          subjectId: subject.id,
          academicYear,
        },
      },
      update: { teacherId },
      create: {
        id,
        teacherId,
        classId,
        subjectId: subject.id,
        academicYear,
      },
    });

    assignments.push({
      teacherId,
      classId,
      className: classConfigs[i % classIds.length].name,
      subjectId: subject.id,
      subjectName: subject.name,
    });
  }

  return { classIds, subjectIds, assignments };
}

async function seedCoursesAndLearningContent(assignments, studentIds) {
  const courseIds = [];
  for (let i = 0; i < 10; i += 1) {
    const a = assignments[i];
    const id = deterministicUuid('0010', i + 1);
    await prisma.course.upsert({
      where: { id },
      update: {},
      create: {
        id,
        title: `${a.subjectName} - Lớp ${a.className}`,
        description: `Khóa học ${a.subjectName} dành cho học sinh lớp ${a.className}.`,
        classId: a.classId,
        subjectId: a.subjectId,
        teacherId: a.teacherId,
        isPublished: true,
      },
    });
    courseIds.push({ id, teacherId: a.teacherId, classIndex: i % 5 });
  }

  // 30 bài giảng (3 bài/khóa)
  const lessonIds = [];
  for (let i = 0; i < 30; i += 1) {
    const course = courseIds[Math.floor(i / 3)];
    const orderIndex = (i % 3) + 1;
    const id = deterministicUuid('0011', i + 1);
    await prisma.lesson.upsert({
      where: { id },
      update: {},
      create: {
        id,
        courseId: course.id,
        title: `Bài ${orderIndex}: ${faker.lorem.words(5)}`,
        content: faker.lorem.paragraphs(2),
        videoUrl: `https://www.youtube.com/watch?v=dQw4w9WgXcQ`,
        orderIndex,
      },
    });
    lessonIds.push(id);
  }

  // 20 tài liệu (2 tài liệu/khóa)
  for (let i = 0; i < 20; i += 1) {
    const course = courseIds[Math.floor(i / 2)];
    const id = deterministicUuid('0012', i + 1);
    const storedFileName = `seed-material-${String(i + 1).padStart(2, '0')}.pdf`;
    await prisma.material.upsert({
      where: { storedFileName },
      update: {},
      create: {
        id,
        courseId: course.id,
        lessonId: lessonIds[Math.floor(i / 2) * 3],
        uploadedById: course.teacherId,
        title: `Tài liệu tham khảo số ${i + 1}`,
        fileName: `tai-lieu-bai-hoc-${i + 1}.pdf`,
        storedFileName,
        mimeType: 'application/pdf',
        fileSize: 204800 + i * 1024,
      },
    });
  }

  // 15 bài tập & 30 bài nộp
  const assignmentIds = [];
  for (let i = 0; i < 15; i += 1) {
    const course = courseIds[i % courseIds.length];
    const id = deterministicUuid('0013', i + 1);
    const dueDate = new Date(Date.now() + (i + 3) * 24 * 60 * 60 * 1000);
    await prisma.assignment.upsert({
      where: { id },
      update: {},
      create: {
        id,
        courseId: course.id,
        title: `Bài tập thực hành số ${i + 1}`,
        description: faker.lorem.paragraph(),
        dueDate,
        maxScore: 10,
      },
    });
    assignmentIds.push({ id, course });
  }

  // 30 bài nộp (2 học sinh thuộc đúng lớp cho mỗi bài tập)
  let subSeq = 1;
  for (let i = 0; i < assignmentIds.length; i += 1) {
    const item = assignmentIds[i];
    const classBase = item.course.classIndex * 20;
    for (let s = 0; s < 2; s += 1) {
      const studentId = studentIds[classBase + s];
      const id = deterministicUuid('0014', subSeq);
      const isGraded = subSeq % 2 === 0;
      await prisma.submission.upsert({
        where: { assignmentId_studentId: { assignmentId: item.id, studentId } },
        update: {},
        create: {
          id,
          assignmentId: item.id,
          studentId,
          content: `Bài làm của học sinh cho bài tập số ${i + 1}: ${faker.lorem.sentence()}`,
          score: isGraded ? 8.5 : null,
          feedback: isGraded ? 'Trình bày rõ ràng, đúng trọng tâm.' : null,
          gradedAt: isGraded ? new Date() : null,
          gradedById: isGraded ? item.course.teacherId : null,
        },
      });
      subSeq += 1;
    }
  }

  // 5 bài kiểm tra & 50 câu hỏi (10 câu/bài, mỗi câu 4 đáp án)
  const options = ['A', 'B', 'C', 'D'];
  let qSeq = 1;
  for (let i = 0; i < 5; i += 1) {
    const course = courseIds[i];
    const quizId = deterministicUuid('0015', i + 1);
    await prisma.quiz.upsert({
      where: { id: quizId },
      update: {},
      create: {
        id: quizId,
        courseId: course.id,
        title: `Kiểm tra 15 phút số ${i + 1}`,
        description: 'Bài kiểm tra trắc nghiệm kiến thức trọng tâm.',
        durationMinutes: 15,
        startTime: new Date(Date.now() - 24 * 60 * 60 * 1000),
        endTime: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        maxScore: 10,
        isPublished: true,
      },
    });

    for (let q = 1; q <= 10; q += 1) {
      const qId = deterministicUuid('0016', qSeq);
      await prisma.question.upsert({
        where: { id: qId },
        update: {},
        create: {
          id: qId,
          quizId,
          content: `Câu hỏi ${q} (Đề ${i + 1}): ${faker.lorem.sentence()}`,
          optionA: faker.lorem.words(4),
          optionB: faker.lorem.words(4),
          optionC: faker.lorem.words(4),
          optionD: faker.lorem.words(4),
          correctOption: options[(q - 1) % 4],
          orderIndex: q,
        },
      });
      qSeq += 1;
    }

    // Tạo 1 lượt làm mẫu cho mỗi bài kiểm tra để bảng QuizAttempts có dữ liệu kiểm chứng
    const studentId = studentIds[course.classIndex * 20];
    const attemptId = deterministicUuid('0017', i + 1);
    await prisma.quizAttempt.upsert({
      where: { id: attemptId },
      update: {},
      create: {
        id: attemptId,
        quizId,
        studentId,
        startedAt: new Date(Date.now() - 20 * 60 * 1000),
        submittedAt: new Date(Date.now() - 10 * 60 * 1000),
        answers: {},
        correctCount: 8,
        totalQuestions: 10,
        score: 8.0,
        status: 'SUBMITTED',
      },
    });
  }

  return courseIds;
}

async function seedChatSessions(studentIds, courseIds) {
  for (let i = 0; i < 10; i += 1) {
    const sessionId = deterministicUuid('0018', i + 1);
    const studentId = studentIds[i];
    const courseId = courseIds[i % courseIds.length].id;

    await prisma.chatSession.upsert({
      where: { id: sessionId },
      update: {},
      create: {
        id: sessionId,
        studentId,
        courseId,
        title: `Hỏi đáp bài học số ${i + 1}`,
      },
    });

    const userMsgId = deterministicUuid('0019', i * 2 + 1);
    const botMsgId = deterministicUuid('0019', i * 2 + 2);

    await prisma.chatMessage.upsert({
      where: { id: userMsgId },
      update: {},
      create: {
        id: userMsgId,
        sessionId,
        role: 'USER',
        content: 'Thầy/AI ơi, em cần gợi ý cách giải bài tập tuần này.',
        status: 'COMPLETED',
      },
    });

    await prisma.chatMessage.upsert({
      where: { id: botMsgId },
      update: {},
      create: {
        id: botMsgId,
        sessionId,
        role: 'ASSISTANT',
        content: 'Chào em! Hãy xác định dữ kiện đề bài cho trước và công thức liên quan trước nhé.',
        status: 'COMPLETED',
        tokenCount: 42,
      },
    });
  }
}

async function printSummaryCounts() {
  const counts = await Promise.all([
    prisma.user.count({ where: { role: 'ADMIN' } }),
    prisma.user.count({ where: { role: 'TEACHER' } }),
    prisma.user.count({ where: { role: 'STUDENT' } }),
    prisma.teacherProfile.count(),
    prisma.studentProfile.count(),
    prisma.class.count(),
    prisma.classStudent.count(),
    prisma.subject.count(),
    prisma.teachingAssignment.count(),
    prisma.course.count(),
    prisma.lesson.count(),
    prisma.material.count(),
    prisma.assignment.count(),
    prisma.submission.count(),
    prisma.quiz.count(),
    prisma.question.count(),
    prisma.quizAttempt.count(),
    prisma.chatSession.count(),
    prisma.chatMessage.count(),
  ]);

  const rows = [
    { Bang: 'Users (ADMIN)', SoBanGhi: counts[0], YeuCau: 1 },
    { Bang: 'Users (TEACHER)', SoBanGhi: counts[1], YeuCau: 20 },
    { Bang: 'Users (STUDENT)', SoBanGhi: counts[2], YeuCau: 100 },
    { Bang: 'TeacherProfiles', SoBanGhi: counts[3], YeuCau: 20 },
    { Bang: 'StudentProfiles', SoBanGhi: counts[4], YeuCau: 100 },
    { Bang: 'Classes', SoBanGhi: counts[5], YeuCau: 5 },
    { Bang: 'ClassStudents', SoBanGhi: counts[6], YeuCau: 100 },
    { Bang: 'Subjects', SoBanGhi: counts[7], YeuCau: 6 },
    { Bang: 'TeachingAssignments', SoBanGhi: counts[8], YeuCau: 10 },
    { Bang: 'Courses', SoBanGhi: counts[9], YeuCau: 10 },
    { Bang: 'Lessons', SoBanGhi: counts[10], YeuCau: 30 },
    { Bang: 'Materials', SoBanGhi: counts[11], YeuCau: 20 },
    { Bang: 'Assignments', SoBanGhi: counts[12], YeuCau: 15 },
    { Bang: 'Submissions', SoBanGhi: counts[13], YeuCau: 30 },
    { Bang: 'Quizzes', SoBanGhi: counts[14], YeuCau: 5 },
    { Bang: 'Questions', SoBanGhi: counts[15], YeuCau: 50 },
    { Bang: 'QuizAttempts', SoBanGhi: counts[16], YeuCau: 5 },
    { Bang: 'ChatSessions', SoBanGhi: counts[17], YeuCau: 10 },
    { Bang: 'ChatMessages', SoBanGhi: counts[18], YeuCau: 20 },
  ];

  console.log('\n=== KET QUA SEED DU LIEU MAU ===');
  console.table(rows);
}

async function main() {
  const passwordHash = await hashPassword(DEMO_SEED_PASSWORD);
  const { teacherIds, studentIds } = await seedUsersAndProfiles(passwordHash);
  const { assignments } = await seedClassesAndSubjects(teacherIds, studentIds);
  const courseIds = await seedCoursesAndLearningContent(assignments, studentIds);
  await seedChatSessions(studentIds, courseIds);
  await printSummaryCounts();
}

main()
  .catch((err) => {
    console.error('Seed thất bại:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
