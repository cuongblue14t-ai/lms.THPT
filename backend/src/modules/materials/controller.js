import { sendDownloadPayload } from '../../utils/fileStorage.js';
import { sendSuccess } from '../../utils/response.js';
import { createMaterialBodySchema } from './schema.js';
import * as materialsService from './service.js';

export async function checkCourseOwnership(req, res, next) {
  try {
    await materialsService.verifyTeacherCourseOwnership(req.validated.params.courseId, req.user.id);
    return next();
  } catch (err) {
    return next(err);
  }
}

export async function listByCourse(req, res, next) {
  try {
    const { items, meta } = await materialsService.listMaterialsByCourse(
      req.validated.params.courseId,
      req.validated.query,
      req.user,
    );
    return sendSuccess(res, { data: items, meta });
  } catch (err) {
    return next(err);
  }
}

export async function upload(req, res, next) {
  try {
    const body = await createMaterialBodySchema.parseAsync({
      title: req.body?.title,
      lessonId: req.body?.lessonId || undefined,
    });
    const material = await materialsService.createMaterial(
      req.validated.params.courseId,
      req.user.id,
      body,
      req.file,
    );
    req._uploadedSubFolder = null;
    return sendSuccess(res, { statusCode: 201, data: material });
  } catch (err) {
    return next(err);
  }
}

export async function download(req, res, next) {
  try {
    const payload = await materialsService.getMaterialDownloadInfo(
      req.validated.params.id,
      req.user,
    );
    return sendDownloadPayload(res, payload);
  } catch (err) {
    return next(err);
  }
}

export async function remove(req, res, next) {
  try {
    await materialsService.deleteMaterial(req.validated.params.id, req.user.id);
    return sendSuccess(res, { data: { message: 'Đã xóa tài liệu.' } });
  } catch (err) {
    return next(err);
  }
}
