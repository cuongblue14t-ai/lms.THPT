import { sendDownloadPayload } from '../../utils/fileStorage.js';
import { sendSuccess } from '../../utils/response.js';
import { submitAssignmentBodySchema } from './schema.js';
import * as assignmentsService from './service.js';

export async function listByCourse(req, res, next) {
  try {
    const { items, meta } = await assignmentsService.listAssignmentsByCourse(
      req.validated.params.courseId,
      req.validated.query,
      req.user,
    );
    return sendSuccess(res, { data: items, meta });
  } catch (err) {
    return next(err);
  }
}

export async function getById(req, res, next) {
  try {
    const item = await assignmentsService.getAssignmentById(req.validated.params.id, req.user);
    return sendSuccess(res, { data: item });
  } catch (err) {
    return next(err);
  }
}

export async function create(req, res, next) {
  try {
    const item = await assignmentsService.createAssignment(
      req.validated.params.courseId,
      req.user.id,
      req.body,
    );
    return sendSuccess(res, { statusCode: 201, data: item });
  } catch (err) {
    return next(err);
  }
}

export async function update(req, res, next) {
  try {
    const item = await assignmentsService.updateAssignment(
      req.validated.params.id,
      req.user.id,
      req.body,
    );
    return sendSuccess(res, { data: item });
  } catch (err) {
    return next(err);
  }
}

export async function remove(req, res, next) {
  try {
    await assignmentsService.deleteAssignment(req.validated.params.id, req.user.id);
    return sendSuccess(res, { data: { message: 'Đã xóa bài tập.' } });
  } catch (err) {
    return next(err);
  }
}

export async function listSubmissions(req, res, next) {
  try {
    const { items, meta } = await assignmentsService.listSubmissionsByAssignment(
      req.validated.params.id,
      req.validated.query,
      req.user.id,
    );
    return sendSuccess(res, { data: items, meta });
  } catch (err) {
    return next(err);
  }
}

export async function grade(req, res, next) {
  try {
    const item = await assignmentsService.gradeSubmission(
      req.validated.params.id,
      req.user.id,
      req.body,
    );
    return sendSuccess(res, { data: item });
  } catch (err) {
    return next(err);
  }
}

export async function downloadSubmission(req, res, next) {
  try {
    const payload = await assignmentsService.getSubmissionDownloadInfo(
      req.validated.params.id,
      req.user,
    );
    return sendDownloadPayload(res, payload);
  } catch (err) {
    return next(err);
  }
}

export async function checkCanSubmit(req, res, next) {
  try {
    await assignmentsService.verifyStudentCanSubmit(req.validated.params.id, req.user.id);
    return next();
  } catch (err) {
    return next(err);
  }
}

export async function submit(req, res, next) {
  try {
    const body = await submitAssignmentBodySchema.parseAsync({
      content: req.body?.content !== undefined ? req.body.content : undefined,
    });
    const submission = await assignmentsService.submitAssignment(
      req.validated.params.id,
      req.user.id,
      body.content,
      req.file,
    );
    req._uploadedSubFolder = null;
    return sendSuccess(res, { statusCode: 201, data: submission });
  } catch (err) {
    return next(err);
  }
}

export async function getMySubmission(req, res, next) {
  try {
    const item = await assignmentsService.getMySubmission(req.validated.params.id, req.user);
    return sendSuccess(res, { data: item });
  } catch (err) {
    return next(err);
  }
}

export async function removeMySubmissionFile(req, res, next) {
  try {
    const updated = await assignmentsService.removeSubmissionFile(
      req.validated.params.id,
      req.user.id,
    );
    return sendSuccess(res, { data: updated });
  } catch (err) {
    return next(err);
  }
}
