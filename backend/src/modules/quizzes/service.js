import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/response.js';
import { assertCourseReadAccess, assertTeacherOwnsCourse } from '../../utils/courseAccess.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';
import { parseQuizQuestionsFromText } from './txtParser.js';

const TECHNICAL_GRACE_MS = 30 * 1000;

const PUBLIC_QUESTION_SELECT = {
  id: true,
  content: true,
  optionA: true,
  optionB: true,
  optionC: true,
  optionD: true,
  orderIndex: true,
};

function computeEffectiveDeadlineMs(attempt, quiz) {
  const durationEnd = new Date(attempt.startedAt).getTime() + quiz.durationMinutes * 60 * 1000 + TECHNICAL_GRACE_MS;
  if (!quiz.endTime) return durationEnd;
  return Math.min(durationEnd, new Date(quiz.endTime).getTime() + TECHNICAL_GRACE_MS);
}

export async function listQuizzesByCourse(courseId, query, user) {
  await assertCourseReadAccess(courseId, user);
  const { page, limit, skip } = parsePagination(query);

  const where = { courseId };
  if (user.role === 'STUDENT') {
    where.isPublished = true;
  }

  const [items, total] = await Promise.all([
    prisma.quiz.findMany({
      where,
      include: { _count: { select: { questions: true, attempts: true } } },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.quiz.count({ where }),
  ]);

  return { items, meta: buildPaginationMeta(page, limit, total) };
}

export async function getQuizById(quizId, user) {
  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    include: { _count: { select: { questions: true } } },
  });
  if (!quiz) throw new AppError(404, 'QUIZ_NOT_FOUND', 'Không tìm thấy bài kiểm tra.');

  await assertCourseReadAccess(quiz.courseId, user);

  if (user.role === 'STUDENT') {
    if (!quiz.isPublished) {
      throw new AppError(403, 'FORBIDDEN', 'Bài kiểm tra chưa được mở.');
    }
    const myAttempts = await prisma.quizAttempt.findMany({
      where: { quizId, studentId: user.id },
      orderBy: { startedAt: 'desc' },
    });
    return { ...quiz, myAttempts };
  }

  const questions = await prisma.question.findMany({
    where: { quizId },
    orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
  });
  return { ...quiz, questions };
}

export async function createQuiz(courseId, teacherId, input) {
  await assertTeacherOwnsCourse(courseId, teacherId);

  if (input.startTime && input.endTime && input.endTime <= input.startTime) {
    throw new AppError(400, 'INVALID_TIME_RANGE', 'Thời gian đóng bài phải sau thời gian mở bài.');
  }

  return prisma.quiz.create({
    data: {
      courseId,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      durationMinutes: input.durationMinutes,
      startTime: input.startTime || null,
      endTime: input.endTime || null,
      maxScore: input.maxScore ?? 10,
      isPublished: input.isPublished ?? false,
    },
    include: { _count: { select: { questions: true } } },
  });
}

export async function updateQuiz(quizId, teacherId, input) {
  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    include: { _count: { select: { questions: true } } },
  });
  if (!quiz) throw new AppError(404, 'QUIZ_NOT_FOUND', 'Không tìm thấy bài kiểm tra.');
  await assertTeacherOwnsCourse(quiz.courseId, teacherId);

  if (input.isPublished === true && quiz._count.questions === 0) {
    throw new AppError(400, 'QUIZ_NO_QUESTIONS', 'Cần có ít nhất 1 câu hỏi trước khi công bố bài kiểm tra.');
  }

  const nextStart = input.startTime !== undefined ? input.startTime : quiz.startTime;
  const nextEnd = input.endTime !== undefined ? input.endTime : quiz.endTime;
  if (nextStart && nextEnd && nextEnd <= nextStart) {
    throw new AppError(400, 'INVALID_TIME_RANGE', 'Thời gian đóng bài phải sau thời gian mở bài.');
  }

  const data = {};
  if (input.title !== undefined) data.title = input.title.trim();
  if (input.description !== undefined) data.description = input.description?.trim() || null;
  if (input.durationMinutes !== undefined) data.durationMinutes = input.durationMinutes;
  if (input.startTime !== undefined) data.startTime = input.startTime;
  if (input.endTime !== undefined) data.endTime = input.endTime;
  if (input.maxScore !== undefined) data.maxScore = input.maxScore;
  if (input.isPublished !== undefined) data.isPublished = input.isPublished;

  return prisma.quiz.update({ where: { id: quizId }, data });
}

export async function deleteQuiz(quizId, teacherId) {
  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    select: { id: true, courseId: true },
  });
  if (!quiz) throw new AppError(404, 'QUIZ_NOT_FOUND', 'Không tìm thấy bài kiểm tra.');
  await assertTeacherOwnsCourse(quiz.courseId, teacherId);

  await prisma.quiz.delete({ where: { id: quizId } });
}

export async function addQuestion(quizId, teacherId, input) {
  const quiz = await prisma.quiz.findUnique({ where: { id: quizId } });
  if (!quiz) throw new AppError(404, 'QUIZ_NOT_FOUND', 'Không tìm thấy bài kiểm tra.');
  await assertTeacherOwnsCourse(quiz.courseId, teacherId);

  let orderIndex = input.orderIndex;
  if (!orderIndex) {
    orderIndex = (await prisma.question.count({ where: { quizId } })) + 1;
  }

  return prisma.question.create({
    data: {
      quizId,
      content: input.content.trim(),
      optionA: input.optionA.trim(),
      optionB: input.optionB.trim(),
      optionC: input.optionC.trim(),
      optionD: input.optionD.trim(),
      correctOption: input.correctOption,
      orderIndex,
    },
  });
}

export async function updateQuestion(questionId, teacherId, input) {
  const question = await prisma.question.findUnique({
    where: { id: questionId },
    include: { quiz: true },
  });
  if (!question) throw new AppError(404, 'QUESTION_NOT_FOUND', 'Không tìm thấy câu hỏi.');
  await assertTeacherOwnsCourse(question.quiz.courseId, teacherId);

  const data = {};
  for (const field of ['content', 'optionA', 'optionB', 'optionC', 'optionD']) {
    if (input[field] !== undefined) data[field] = input[field].trim();
  }
  if (input.correctOption !== undefined) data.correctOption = input.correctOption;
  if (input.orderIndex !== undefined) data.orderIndex = input.orderIndex;

  return prisma.question.update({ where: { id: questionId }, data });
}

export async function deleteQuestion(questionId, teacherId) {
  const question = await prisma.question.findUnique({
    where: { id: questionId },
    include: { quiz: true },
  });
  if (!question) throw new AppError(404, 'QUESTION_NOT_FOUND', 'Không tìm thấy câu hỏi.');
  await assertTeacherOwnsCourse(question.quiz.courseId, teacherId);

  await prisma.question.delete({ where: { id: questionId } });
}

export async function importQuestionsFromTxt(quizId, teacherId, rawText) {
  const quiz = await prisma.quiz.findUnique({ where: { id: quizId } });
  if (!quiz) throw new AppError(404, 'QUIZ_NOT_FOUND', 'Không tìm thấy bài kiểm tra.');
  await assertTeacherOwnsCourse(quiz.courseId, teacherId);

  const parsedQuestions = parseQuizQuestionsFromText(rawText);
  const startCount = await prisma.question.count({ where: { quizId } });

  const created = await prisma.$transaction((tx) =>
    Promise.all(
      parsedQuestions.map((item, idx) =>
        tx.question.create({
          data: {
            quizId,
            ...item,
            orderIndex: startCount + idx + 1,
          },
        }),
      ),
    ),
  );

  return { importedCount: created.length, questions: created };
}

export async function createQuizFromTxt(courseId, teacherId, input, rawText) {
  await assertTeacherOwnsCourse(courseId, teacherId);
  const parsedQuestions = parseQuizQuestionsFromText(rawText);

  return prisma.$transaction(async (tx) => {
    const quiz = await tx.quiz.create({
      data: {
        courseId,
        title: input.title.trim(),
        description: input.description?.trim() || null,
        durationMinutes: input.durationMinutes,
        maxScore: input.maxScore ?? 10,
        isPublished: input.isPublished ?? false,
      },
    });

    await tx.question.createMany({
      data: parsedQuestions.map((item, idx) => ({
        quizId: quiz.id,
        ...item,
        orderIndex: idx + 1,
      })),
    });

    return {
      ...quiz,
      importedCount: parsedQuestions.length,
      _count: { questions: parsedQuestions.length },
    };
  });
}

export async function startQuizAttempt(quizId, student) {
  const quiz = await prisma.quiz.findUnique({ where: { id: quizId } });
  if (!quiz) throw new AppError(404, 'QUIZ_NOT_FOUND', 'Không tìm thấy bài kiểm tra.');
  await assertCourseReadAccess(quiz.courseId, student);

  if (!quiz.isPublished) {
    throw new AppError(403, 'FORBIDDEN', 'Bài kiểm tra hiện chưa được công bố.');
  }

  const now = Date.now();
  if (quiz.startTime && now < new Date(quiz.startTime).getTime()) {
    throw new AppError(400, 'QUIZ_NOT_OPENED', 'Bài kiểm tra chưa đến thời gian mở.');
  }
  if (quiz.endTime && now > new Date(quiz.endTime).getTime()) {
    throw new AppError(400, 'QUIZ_CLOSED', 'Bài kiểm tra đã hết thời gian mở.');
  }

  const questions = await prisma.question.findMany({
    where: { quizId },
    select: PUBLIC_QUESTION_SELECT,
    orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
  });
  if (questions.length === 0) {
    throw new AppError(400, 'QUIZ_EMPTY', 'Bài kiểm tra hiện chưa có câu hỏi.');
  }

  const existingInProgress = await prisma.quizAttempt.findFirst({
    where: { quizId, studentId: student.id, status: 'IN_PROGRESS' },
    orderBy: { startedAt: 'desc' },
  });

  let attempt = existingInProgress;
  if (attempt && now > computeEffectiveDeadlineMs(attempt, quiz)) {
    attempt = null;
  }

  if (!attempt) {
    attempt = await prisma.quizAttempt.create({
      data: {
        quizId,
        studentId: student.id,
        totalQuestions: questions.length,
        status: 'IN_PROGRESS',
      },
    });
  }

  return { attempt, quiz, questions };
}

export async function submitQuizAttempt(attemptId, studentId, answers) {
  const attempt = await prisma.quizAttempt.findUnique({
    where: { id: attemptId },
    include: { quiz: true },
  });
  if (!attempt) throw new AppError(404, 'ATTEMPT_NOT_FOUND', 'Không tìm thấy lượt làm bài.');
  if (attempt.studentId !== studentId) {
    throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền nộp lượt làm bài của học sinh khác.');
  }
  if (attempt.status === 'SUBMITTED') {
    throw new AppError(400, 'ALREADY_SUBMITTED', 'Lượt làm bài này đã được nộp trước đó.');
  }

  const deadlineMs = computeEffectiveDeadlineMs(attempt, attempt.quiz);
  if (Date.now() > deadlineMs) {
    throw new AppError(400, 'QUIZ_TIME_EXPIRED', 'Đã hết thời gian làm bài kiểm tra, không thể nộp bài.');
  }

  const questions = await prisma.question.findMany({
    where: { quizId: attempt.quizId },
    select: { id: true, correctOption: true },
  });

  let correctCount = 0;
  for (const q of questions) {
    if (answers[q.id] === q.correctOption) {
      correctCount += 1;
    }
  }

  const totalQuestions = questions.length;
  const maxScore = Number(attempt.quiz.maxScore);
  const score = totalQuestions > 0 ? Number(((correctCount / totalQuestions) * maxScore).toFixed(2)) : 0;

  return prisma.quizAttempt.update({
    where: { id: attemptId },
    data: {
      answers,
      correctCount,
      totalQuestions,
      score,
      submittedAt: new Date(),
      status: 'SUBMITTED',
    },
  });
}

export async function listQuizAttempts(quizId, query, user) {
  const quiz = await prisma.quiz.findUnique({ where: { id: quizId } });
  if (!quiz) throw new AppError(404, 'QUIZ_NOT_FOUND', 'Không tìm thấy bài kiểm tra.');

  const where = { quizId };
  if (user.role === 'TEACHER') {
    await assertTeacherOwnsCourse(quiz.courseId, user.id);
  } else if (user.role === 'STUDENT') {
    await assertCourseReadAccess(quiz.courseId, user);
    where.studentId = user.id;
  }

  const { page, limit, skip } = parsePagination(query);
  const [items, total] = await Promise.all([
    prisma.quizAttempt.findMany({
      where,
      include: {
        student: {
          select: { id: true, fullName: true, email: true, studentProfile: true },
        },
      },
      orderBy: { startedAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.quizAttempt.count({ where }),
  ]);

  return { items, meta: buildPaginationMeta(page, limit, total) };
}
