import { AppError } from '../utils/response.js';

/**
 * Xác thực dữ liệu request (body, query, params) bằng schema Zod.
 */
export function validate(schemas) {
  return async (req, res, next) => {
    try {
      req.validated = {};

      if (schemas.params) {
        req.validated.params = await schemas.params.parseAsync(req.params);
      }
      if (schemas.query) {
        req.validated.query = await schemas.query.parseAsync(req.query);
      }
      if (schemas.body) {
        req.body = await schemas.body.parseAsync(req.body);
        req.validated.body = req.body;
      }

      return next();
    } catch (err) {
      if (err?.name === 'ZodError') {
        const firstIssue = err.issues?.[0]?.message || 'Dữ liệu đầu vào không hợp lệ.';
        return next(new AppError(400, 'VALIDATION_ERROR', firstIssue));
      }
      return next(err);
    }
  };
}
