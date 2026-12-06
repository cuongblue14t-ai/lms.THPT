import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/response.js';
import { assertCourseReadAccess } from '../../utils/courseAccess.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';
import { requestOpenAICompletion } from './openaiClient.js';

const CONTEXT_HISTORY_LIMIT = 10;

async function assertSessionOwner(sessionId, studentId) {
  const session = await prisma.chatSession.findUnique({
    where: { id: sessionId },
    include: {
      course: {
        select: {
          id: true,
          title: true,
          subject: { select: { name: true } },
        },
      },
    },
  });

  if (!session) {
    throw new AppError(404, 'CHAT_SESSION_NOT_FOUND', 'Không tìm thấy phiên trò chuyện.');
  }
  if (session.studentId !== studentId) {
    throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền truy cập phiên trò chuyện của người khác.');
  }
  return session;
}

export async function listSessions(studentId, query) {
  const { page, limit, skip } = parsePagination(query);
  const where = { studentId };

  const [items, total] = await Promise.all([
    prisma.chatSession.findMany({
      where,
      include: {
        course: { select: { id: true, title: true } },
        _count: { select: { messages: true } },
      },
      orderBy: { updatedAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.chatSession.count({ where }),
  ]);

  return { items, meta: buildPaginationMeta(page, limit, total) };
}

export async function createSession(studentId, input) {
  if (input.courseId) {
    await assertCourseReadAccess(input.courseId, { id: studentId, role: 'STUDENT' });
  }

  return prisma.chatSession.create({
    data: {
      studentId,
      courseId: input.courseId || null,
      title: input.title?.trim() || 'Phiên trò chuyện mới',
    },
    include: {
      course: { select: { id: true, title: true } },
      _count: { select: { messages: true } },
    },
  });
}

export async function listMessages(sessionId, studentId, query) {
  await assertSessionOwner(sessionId, studentId);
  const { page, limit, skip } = parsePagination(query);

  const [items, total] = await Promise.all([
    prisma.chatMessage.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'asc' },
      skip,
      take: limit,
    }),
    prisma.chatMessage.count({ where: { sessionId } }),
  ]);

  return { items, meta: buildPaginationMeta(page, limit, total) };
}

export async function sendMessage(sessionId, studentId, content, { callOpenAI = requestOpenAICompletion } = {}) {
  const session = await assertSessionOwner(sessionId, studentId);
  const trimmedContent = content.trim();

  // Lưu câu hỏi của học sinh ngay để bảo toàn dữ liệu khi OpenAI lỗi/timeout
  const userMessage = await prisma.chatMessage.create({
    data: {
      sessionId,
      role: 'USER',
      content: trimmedContent,
      status: 'COMPLETED',
    },
  });

  const nextTitle =
    session.title === 'Phiên trò chuyện mới' ? trimmedContent.slice(0, 60) : session.title;
  await prisma.chatSession.update({
    where: { id: sessionId },
    data: { title: nextTitle, updatedAt: new Date() },
  });

  const recentDesc = await prisma.chatMessage.findMany({
    where: { sessionId, role: { in: ['USER', 'ASSISTANT'] } },
    orderBy: { createdAt: 'desc' },
    take: CONTEXT_HISTORY_LIMIT,
    select: { role: true, content: true },
  });
  const contextMessages = recentDesc.reverse();

  const aiReply = await callOpenAI({
    messages: contextMessages,
    courseContext: session.course,
  });

  const assistantMessage = await prisma.chatMessage.create({
    data: {
      sessionId,
      role: 'ASSISTANT',
      content: aiReply.content,
      tokenCount: aiReply.tokenCount ?? null,
      status: 'COMPLETED',
    },
  });

  await prisma.chatSession.update({
    where: { id: sessionId },
    data: { updatedAt: new Date() },
  });

  return { userMessage, assistantMessage };
}

export async function deleteSession(sessionId, studentId) {
  await assertSessionOwner(sessionId, studentId);
  await prisma.chatSession.delete({ where: { id: sessionId } });
}
