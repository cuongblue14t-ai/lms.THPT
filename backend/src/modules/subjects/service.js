import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/response.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';

export async function listSubjects(query) {
  const { page, limit, skip } = parsePagination(query);
  const where = {};

  if (query.search) {
    where.OR = [
      { code: { contains: query.search, mode: 'insensitive' } },
      { name: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.subject.findMany({
      where,
      orderBy: { name: 'asc' },
      skip,
      take: limit,
    }),
    prisma.subject.count({ where }),
  ]);

  return { items, meta: buildPaginationMeta(page, limit, total) };
}

export async function createSubject(input) {
  const code = input.code.trim().toUpperCase();
  const existing = await prisma.subject.findUnique({ where: { code } });
  if (existing) {
    throw new AppError(409, 'SUBJECT_CODE_EXISTS', 'Mã môn học đã tồn tại.');
  }

  return prisma.subject.create({
    data: {
      code,
      name: input.name.trim(),
      description: input.description?.trim() || null,
    },
  });
}

export async function updateSubject(id, input) {
  const current = await prisma.subject.findUnique({ where: { id } });
  if (!current) {
    throw new AppError(404, 'SUBJECT_NOT_FOUND', 'Không tìm thấy môn học.');
  }

  const nextCode = input.code ? input.code.trim().toUpperCase() : current.code;
  if (nextCode !== current.code) {
    const dup = await prisma.subject.findUnique({ where: { code: nextCode } });
    if (dup) {
      throw new AppError(409, 'SUBJECT_CODE_EXISTS', 'Mã môn học đã tồn tại.');
    }
  }

  return prisma.subject.update({
    where: { id },
    data: {
      code: nextCode,
      name: input.name ? input.name.trim() : current.name,
      description: input.description !== undefined ? input.description?.trim() || null : current.description,
    },
  });
}

export async function deleteSubject(id) {
  const existing = await prisma.subject.findUnique({
    where: { id },
    select: {
      id: true,
      _count: { select: { teachingAssignments: true, courses: true } },
    },
  });
  if (!existing) {
    throw new AppError(404, 'SUBJECT_NOT_FOUND', 'Không tìm thấy môn học.');
  }
  if (existing._count.teachingAssignments > 0 || existing._count.courses > 0) {
    throw new AppError(
      409,
      'SUBJECT_IN_USE',
      'Môn học đang được sử dụng trong phân công giảng dạy hoặc khóa học, không thể xóa.',
    );
  }

  await prisma.subject.delete({ where: { id } });
}
