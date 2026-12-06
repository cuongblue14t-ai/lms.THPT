import fs from 'node:fs';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/response.js';
import { assertCourseReadAccess, assertTeacherOwnsCourse } from '../../utils/courseAccess.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';
import { removeUploadedFile, resolveSafeUploadPath } from '../../middleware/upload.js';

export async function verifyTeacherCourseOwnership(courseId, teacherId) {
  return assertTeacherOwnsCourse(courseId, teacherId);
}

export async function listMaterialsByCourse(courseId, query, user) {
  await assertCourseReadAccess(courseId, user);
  const { page, limit, skip } = parsePagination(query);

  const [items, total] = await Promise.all([
    prisma.material.findMany({
      where: { courseId },
      include: {
        lesson: { select: { id: true, title: true } },
        uploadedBy: { select: { id: true, fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.material.count({ where: { courseId } }),
  ]);

  return { items, meta: buildPaginationMeta(page, limit, total) };
}

export async function createMaterial(courseId, teacherId, input, file) {
  if (!file) {
    throw new AppError(400, 'FILE_REQUIRED', 'Vui lòng chọn tệp tài liệu để tải lên.');
  }

  await assertTeacherOwnsCourse(courseId, teacherId);

  if (input.lessonId) {
    const lesson = await prisma.lesson.findFirst({
      where: { id: input.lessonId, courseId },
      select: { id: true },
    });
    if (!lesson) {
      throw new AppError(404, 'LESSON_NOT_FOUND', 'Bài giảng không thuộc khóa học này.');
    }
  }

  return prisma.material.create({
    data: {
      courseId,
      lessonId: input.lessonId || null,
      uploadedById: teacherId,
      title: input.title.trim(),
      fileName: file.originalname,
      storedFileName: file.filename,
      mimeType: file.mimetype,
      fileSize: file.size,
    },
    include: {
      lesson: { select: { id: true, title: true } },
      uploadedBy: { select: { id: true, fullName: true } },
    },
  });
}

export async function getMaterialDownloadInfo(materialId, user) {
  const material = await prisma.material.findUnique({ where: { id: materialId } });
  if (!material) {
    throw new AppError(404, 'MATERIAL_NOT_FOUND', 'Không tìm thấy tài liệu.');
  }

  await assertCourseReadAccess(material.courseId, user);

  const filePath = resolveSafeUploadPath('materials', material.storedFileName);
  if (!fs.existsSync(filePath)) {
    throw new AppError(404, 'FILE_NOT_FOUND', 'Tệp tài liệu không còn tồn tại trên máy chủ.');
  }

  return { filePath, fileName: material.fileName };
}

export async function deleteMaterial(materialId, teacherId) {
  const material = await prisma.material.findUnique({ where: { id: materialId } });
  if (!material) {
    throw new AppError(404, 'MATERIAL_NOT_FOUND', 'Không tìm thấy tài liệu.');
  }

  await assertTeacherOwnsCourse(material.courseId, teacherId);

  await prisma.material.delete({ where: { id: materialId } });
  await removeUploadedFile('materials', material.storedFileName);
}
