import { prisma } from '../config/prisma.js';
import { verifyAccessToken } from '../utils/jwt.js';
import { AppError } from '../utils/response.js';

export function createAuthenticate(findUserById) {
  return async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập để tiếp tục.'));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Token xác thực không hợp lệ.'));
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      return next(new AppError(401, 'TOKEN_INVALID', 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.'));
    }

    try {
      const user = await findUserById(payload.sub);
      if (!user || !user.isActive) {
        return next(new AppError(401, 'UNAUTHORIZED', 'Tài khoản không tồn tại hoặc đã bị khóa.'));
      }

      req.user = user;
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

export const authenticate = createAuthenticate((id) =>
  prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      isActive: true,
    },
  }),
);
