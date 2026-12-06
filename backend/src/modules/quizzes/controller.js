import { AppError, sendSuccess } from '../../utils/response.js';
import * as quizzesService from './service.js';

function resolveRawTxtInput(req) {
  if (req.file?.buffer) {
    return req.file.buffer.toString('utf8');
  }
  if (typeof req.body?.rawText === 'string' && req.body.rawText.trim()) {
    return req.body.rawText;
  }
  throw new AppError(
    400,
    'TXT_INPUT_REQUIRED',
    'Vui lòng chọn tệp .txt hoặc nhập nội dung bộ câu hỏi.',
  );
}

export async function listByCourse(req, res, next) {
  try {
    const { items, meta } = await quizzesService.listQuizzesByCourse(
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
    const quiz = await quizzesService.getQuizById(req.validated.params.id, req.user);
    return sendSuccess(res, { data: quiz });
  } catch (err) {
    return next(err);
  }
}

export async function create(req, res, next) {
  try {
    const quiz = await quizzesService.createQuiz(
      req.validated.params.courseId,
      req.user.id,
      req.body,
    );
    return sendSuccess(res, { statusCode: 201, data: quiz });
  } catch (err) {
    return next(err);
  }
}

export async function update(req, res, next) {
  try {
    const quiz = await quizzesService.updateQuiz(req.validated.params.id, req.user.id, req.body);
    return sendSuccess(res, { data: quiz });
  } catch (err) {
    return next(err);
  }
}

export async function remove(req, res, next) {
  try {
    await quizzesService.deleteQuiz(req.validated.params.id, req.user.id);
    return sendSuccess(res, { data: { message: 'Đã xóa bài kiểm tra.' } });
  } catch (err) {
    return next(err);
  }
}

export async function addQuestion(req, res, next) {
  try {
    const question = await quizzesService.addQuestion(
      req.validated.params.id,
      req.user.id,
      req.body,
    );
    return sendSuccess(res, { statusCode: 201, data: question });
  } catch (err) {
    return next(err);
  }
}

export async function updateQuestion(req, res, next) {
  try {
    const question = await quizzesService.updateQuestion(
      req.validated.params.id,
      req.user.id,
      req.body,
    );
    return sendSuccess(res, { data: question });
  } catch (err) {
    return next(err);
  }
}

export async function deleteQuestion(req, res, next) {
  try {
    await quizzesService.deleteQuestion(req.validated.params.id, req.user.id);
    return sendSuccess(res, { data: { message: 'Đã xóa câu hỏi.' } });
  } catch (err) {
    return next(err);
  }
}

export async function createFromTxt(req, res, next) {
  try {
    const rawText = resolveRawTxtInput(req);
    const quiz = await quizzesService.createQuizFromTxt(
      req.validated.params.courseId,
      req.user.id,
      req.body,
      rawText,
    );
    return sendSuccess(res, { statusCode: 201, data: quiz });
  } catch (err) {
    return next(err);
  }
}

export async function importQuestions(req, res, next) {
  try {
    const rawText = resolveRawTxtInput(req);
    const result = await quizzesService.importQuestionsFromTxt(
      req.validated.params.id,
      req.user.id,
      rawText,
    );
    return sendSuccess(res, { statusCode: 201, data: result });
  } catch (err) {
    return next(err);
  }
}

export async function startAttempt(req, res, next) {
  try {
    const result = await quizzesService.startQuizAttempt(req.validated.params.id, req.user);
    return sendSuccess(res, { statusCode: 201, data: result });
  } catch (err) {
    return next(err);
  }
}

export async function submitAttempt(req, res, next) {
  try {
    const result = await quizzesService.submitQuizAttempt(
      req.validated.params.attemptId,
      req.user.id,
      req.body.answers,
    );
    return sendSuccess(res, { data: result });
  } catch (err) {
    return next(err);
  }
}

export async function listAttempts(req, res, next) {
  try {
    const { items, meta } = await quizzesService.listQuizAttempts(
      req.validated.params.id,
      req.validated.query,
      req.user,
    );
    return sendSuccess(res, { data: items, meta });
  } catch (err) {
    return next(err);
  }
}
