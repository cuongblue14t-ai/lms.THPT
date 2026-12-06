import rateLimit from 'express-rate-limit';

const MAX_STORE_ENTRIES = 2000;

function isTestEnvironment() {
  return (
    typeof process !== 'undefined' &&
    (process.env?.NODE_ENV === 'test' || process.argv?.some((arg) => arg.endsWith('.test.js')))
  );
}

/**
 * Store giới hạn tần suất không dùng setInterval ở global scope để tương thích Cloudflare Workers.
 */
class WorkerSafeRateLimitStore {
  constructor() {
    this.windowMs = 60 * 1000;
    this.hits = new Map();
    this.localKeys = true;
  }

  init(options) {
    this.windowMs = options.windowMs;
  }

  pruneExpired(now) {
    if (this.hits.size <= MAX_STORE_ENTRIES) return;
    for (const [key, entry] of this.hits) {
      if (entry.resetTime <= now) {
        this.hits.delete(key);
      }
    }
  }

  increment(key) {
    const now = Date.now();
    this.pruneExpired(now);

    const existing = this.hits.get(key);
    if (!existing || existing.resetTime <= now) {
      const nextEntry = {
        totalHits: 1,
        resetTime: now + this.windowMs,
      };
      this.hits.set(key, nextEntry);
      return {
        totalHits: nextEntry.totalHits,
        resetTime: new Date(nextEntry.resetTime),
      };
    }

    existing.totalHits += 1;
    return {
      totalHits: existing.totalHits,
      resetTime: new Date(existing.resetTime),
    };
  }

  decrement(key) {
    const existing = this.hits.get(key);
    if (existing && existing.totalHits > 0) {
      existing.totalHits -= 1;
    }
  }

  resetKey(key) {
    this.hits.delete(key);
  }

  resetAll() {
    this.hits.clear();
  }
}

export function createRateLimiter({ windowMs, max, message, keyGenerator, skipInTest = true }) {
  return rateLimit({
    windowMs,
    max,
    store: new WorkerSafeRateLimitStore(),
    standardHeaders: true,
    legacyHeaders: false,
    validate: { ip: false },
    skip: () => skipInTest && isTestEnvironment(),
    keyGenerator:
      keyGenerator ||
      ((req) => {
        const cfIp = req.headers['cf-connecting-ip'];
        if (typeof cfIp === 'string' && cfIp.trim()) {
          return cfIp.trim();
        }
        return req.ip || 'unknown';
      }),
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
