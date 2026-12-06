import fs from 'node:fs';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/response.js';
import { assertCourseReadAccess, assertTeacherOwnsCourse } from '../../utils/courseAccess.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';
import { resolveSafeUploadPath, removeUploadedFile } from '../../middleware/upload.js';

export async function listAssignmentsByCourse(courseId, query, user) {
  await assertCourseReadAccess(courseId, user);
  const { page, limit, skip } = parsePagination(query);

  const [items, total] = await Promise.all([
    prisma.assignment.findMany({
      where: { courseId },
      include: { _count: { select: { submissions: true } } },
      orderBy: { dueDate: 'asc' },
      skip,
      take: limit,
    }),
    prisma.assignment.count({ where: { courseId } }),
  ]);

  return { items, meta: buildPaginationMeta(page, limit, total) };
}

export async function getAssignmentById(assignmentId, user) {
  const assignment = await prisma.assignment.findUnique({
    where: { id: assignmentId },
    include: { _count: { select: { submissions: true } } },
  });
  if (!assignment) {
    throw new AppError(404, 'ASSIGNMENT_NOT_FOUND', 'Không tìm thấy bài tập.');
  }

  await assertCourseReadAccess(assignment.courseId, user);
  return assignment;
}

export async function createAssignment(courseId, teacherId, input) {
  await assertTeacherOwnsCourse(courseId, teacherId);

  return prisma.assignment.create({
    data: {
      courseId,
      title: input.title.trim(),
      description: input.description.trim(),
      dueDate: input.dueDate,
      maxScore: input.maxScore ?? 10,
    },
    include: { _count: { select: { submissions: true } } },
  });
}

export async function updateAssignment(assignmentId, teacherId, input) {
  const assignment = await prisma.assignment.findUnique({ where: { id: assignmentId } });
  if (!assignment) {
    throw new AppError(404, 'ASSIGNMENT_NOT_FOUND', 'Không tìm thấy bài tập.');
  }
  await assertTeacherOwnsCourse(assignment.courseId, teacherId);

  const data = {};
  if (input.title !== undefined) data.title = input.title.trim();
  if (input.description !== undefined) data.description = input.description.trim();
  if (input.dueDate !== undefined) data.dueDate = input.dueDate;
  if (input.maxScore !== undefined) data.maxScore = input.maxScore;

  return prisma.assignment.update({
    where: { id: assignmentId },
    data,
    include: { _count: { select: { submissions: true } } },
  });
}

export async function deleteAssignment(assignmentId, teacherId) {
  const assignment = await prisma.assignment.findUnique({ where: { id: assignmentId } });
  if (!assignment) {
    throw new AppError(404, 'ASSIGNMENT_NOT_FOUND', 'Không tìm thấy bài tập.');
  }
  await assertTeacherOwnsCourse(assignment.courseId, teacherId);

  await prisma.assignment.delete({ where: { id: assignmentId } });
}

export async function listSubmissionsByAssignment(assignmentId, query, teacherId) {
  const assignment = await prisma.assignment.findUnique({ where: { id: assignmentId } });
  if (!assignment) {
    throw new AppError(404, 'ASSIGNMENT_NOT_FOUND', 'Không tìm thấy bài tập.');
  }
  await assertTeacherOwnsCourse(assignment.courseId, teacherId);

  const { page, limit, skip } = parsePagination(query);
  const [items, total] = await Promise.all([
    prisma.submission.findMany({
      where: { assignmentId },
      include: {
        student: {
          select: { id: true, fullName: true, email: true, studentProfile: true },
        },
        gradedBy: { select: { id: true, fullName: true } },
      },
      orderBy: { submittedAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.submission.count({ where: { assignmentId } }),
  ]);

  return { items, meta: buildPaginationMeta(page, limit, total) };
}

export async function gradeSubmission(submissionId, teacherId, { score, feedback }) {
  const submission = await prisma.submission.findUnique({
    where: { id: submissionId },
    include: { assignment: true },
  });
  if (!submission) {
    throw new AppError(404, 'SUBMISSION_NOT_FOUND', 'Không tìm thấy bài nộp.');
  }

  await assertTeacherOwnsCourse(submission.assignment.courseId, teacherId);

  const maxScore = Number(submission.assignment.maxScore);
  if (score > maxScore) {
    throw new AppError(
      400,
      'SCORE_EXCEEDS_MAX',
      `Điểm chấm không được vượt quá điểm tối đa (${maxScore}).`,
    );
  }

  return prisma.submission.update({
    where: { id: submissionId },
    data: {
      score,
      feedback: feedback !== undefined ? feedback.trim() || null : submission.feedback,
      gradedAt: new Date(),
      gradedById: teacherId,
    },
    include: {
      student: {
        select: { id: true, fullName: true, email: true, studentProfile: true },
      },
      gradedBy: { select: { id: true, fullName: true } },
    },
  });
}

export async function getSubmissionDownloadInfo(submissionId, user) {
  const submission = await prisma.submission.findUnique({
    where: { id: submissionId },
    include: { assignment: { include: { course: true } } },
  });
  if (!submission) {
    throw new AppError(404, 'SUBMISSION_NOT_FOUND', 'Không tìm thấy bài nộp.');
  }

  if (user.role === 'STUDENT' && submission.studentId !== user.id) {
    throw new AppError(403, 'FORBIDDEN', 'Bạn chỉ được phép tải bài nộp của chính mình.');
  }
  if (user.role === 'TEACHER' && submission.assignment.course.teacherId !== user.id) {
    throw new AppError(403, 'FORBIDDEN', 'Bạn không phụ trách khóa học của bài nộp này.');
  }

  if (!submission.storedFileName) {
    throw new AppError(404, 'FILE_NOT_FOUND', 'Bài nộp này không có tệp đính kèm.');
  }

  const filePath = resolveSafeUploadPath('submissions', submission.storedFileName);
  if (!fs.existsSync(filePath)) {
    throw new AppError(404, 'FILE_NOT_FOUND', 'Tệp bài nộp không còn tồn tại trên máy chủ.');
  }

  return { filePath, fileName: submission.fileName || submission.storedFileName };
}

export async function verifyStudentCanSubmit(assignmentId, studentId) {
  const assignment = await prisma.assignment.findUnique({
    where: { id: assignmentId },
    include: { course: { select: { id: true, classId: true, isPublished: true } } },
  });

  if (!assignment) {
    throw new AppError(404, 'ASSIGNMENT_NOT_FOUND', 'Không tìm thấy bài tập.');
  }
  if (!assignment.course.isPublished) {
    throw new AppError(403, 'FORBIDDEN', 'Khóa học hiện chưa được mở.');
  }

  const enrolled = await prisma.classStudent.findUnique({
    where: {
      classId_studentId: { classId: assignment.course.classId, studentId },
    },
    select: { id: true },
  });
  if (!enrolled) {
    throw new AppError(403, 'FORBIDDEN', 'Bạn không thuộc lớp học của bài tập này.');
  }

  if (Date.now() > new Date(assignment.dueDate).getTime()) {
    throw new AppError(400, 'ASSIGNMENT_OVERDUE', 'Đã quá hạn nộp bài tập.');
  }

  return assignment;
}

export async function submitAssignment(assignmentId, studentId, content, file) {
  await verifyStudentCanSubmit(assignmentId, studentId);

  const existing = await prisma.submission.findUnique({
    where: { assignmentId_studentId: { assignmentId, studentId } },
  });

  const nextContent =
    content !== undefined ? content.trim() || null : existing?.content || null;
  const hasFile = Boolean(file || existing?.storedFileName);
  if (!nextContent && !hasFile) {
    throw new AppError(400, 'SUBMISSION_EMPTY', 'Vui lòng nhập nội dung bài làm hoặc đính kèm tệp.');
  }

  const data = {
    content: nextContent,
    submittedAt: new Date(),
  };

  if (file) {
    data.fileName = file.originalname;
    data.storedFileName = file.filename;
    data.mimeType = file.mimetype;
    data.fileSize = file.size;
  }

  const saved = await prisma.submission.upsert({
    where: { assignmentId_studentId: { assignmentId, studentId } },
    create: { assignmentId, studentId, ...data },
    update: data,
    include: {
      gradedBy: { select: { id: true, fullName: true } },
    },
  });

  if (file && existing?.storedFileName && existing.storedFileName !== file.filename) {
    await removeUploadedFile('submissions', existing.storedFileName);
  }

  return saved;
}

export async function getMySubmission(assignmentId, user) {
  await getAssignmentById(assignmentId, user);
  return prisma.submission.findUnique({
    where: { assignmentId_studentId: { assignmentId, studentId: user.id } },
    include: {
      gradedBy: { select: { id: true, fullName: true } },
    },
  });
}

export async function removeSubmissionFile(assignmentId, studentId) {
  await verifyStudentCanSubmit(assignmentId, studentId);

  const existing = await prisma.submission.findUnique({
    where: { assignmentId_studentId: { assignmentId, studentId } },
    include: {
      gradedBy: { select: { id: true, fullName: true } },
    },
  });
  if (!existing || !existing.storedFileName) {
    throw new AppError(404, 'FILE_NOT_FOUND', 'Bài nộp hiện chưa có tệp đính kèm.');
  }
  if (existing.score !== null && existing.score !== undefined) {
    throw new AppError(400, 'SUBMISSION_ALREADY_GRADED', 'Bài nộp đã được chấm điểm, không thể gỡ tệp.');
  }

  const oldStoredFileName = existing.storedFileName;
  const hasContent = Boolean(existing.content?.trim());

  let result = null;
  if (hasContent) {
    result = await prisma.submission.update({
      where: { id: existing.id },
      data: {
        fileName: null,
        storedFileName: null,
        mimeType: null,
        fileSize: null,
      },
      include: {
        gradedBy: { select: { id: true, fullName: true } },
      },
    });
  } else {
    await prisma.submission.delete({ where: { id: existing.id } });
  }

  await removeUploadedFile('submissions', oldStoredFileName);
  return result;
}
