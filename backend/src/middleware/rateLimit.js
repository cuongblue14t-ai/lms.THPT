import rateLimit from 'express-rate-limit';

function isTestEnvironment() {
  return process.env.NODE_ENV === 'test' || process.argv.some((arg) => arg.endsWith('.test.js'));
}

export function createRateLimiter({ windowMs, max, message, keyGenerator, skipInTest = true }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => skipInTest && isTestEnvironment(),
    keyGenerator,
    handler: (req, res) => {
      res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message,
        },
      });
    },
  });
}

export const apiRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 100,
  message: 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau 1 phút.',
});

export const loginRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 5,
  message: 'Bạn đã thử đăng nhập quá nhiều lần. Vui lòng thử lại sau 1 phút.',
});

export function createChatRateLimiter({ skipInTest = true } = {}) {
  return createRateLimiter({
    windowMs: 60 * 60 * 1000,
    max: 20,
    skipInTest,
    keyGenerator: (req) => req.user?.id || 'anonymous',
    message: 'Bạn đã vượt quá giới hạn 20 câu hỏi AI mỗi giờ. Vui lòng thử lại sau.',
  });
}

export const chatRateLimiter = createChatRateLimiter();
