import 'dotenv/config';
import { getRequestContext } from './requestContext.js';

function readRuntimeEnv(key, defaultValue = '') {
  const ctxEnv = getRequestContext()?.env;
  if (ctxEnv && ctxEnv[key] !== undefined && ctxEnv[key] !== null) {
    return String(ctxEnv[key]);
  }
  if (typeof process !== 'undefined' && process.env && process.env[key] !== undefined) {
    return String(process.env[key]);
  }
  return defaultValue;
}

function parseCorsOrigins(rawCorsOrigin) {
  const list = String(rawCorsOrigin || 'http://localhost:5173')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  return list.length > 0 ? list : ['http://localhost:5173'];
}

export const env = {
  get port() {
    return Number(readRuntimeEnv('PORT', '5000')) || 5000;
  },
  get nodeEnv() {
    return readRuntimeEnv('NODE_ENV', 'development') || 'development';
  },
  get databaseUrl() {
    return readRuntimeEnv('DATABASE_URL', '');
  },
  get jwtSecret() {
    return readRuntimeEnv('JWT_SECRET', '');
  },
  get jwtExpiresIn() {
    return readRuntimeEnv('JWT_EXPIRES_IN', '1h') || '1h';
  },
  get corsOrigins() {
    return parseCorsOrigins(readRuntimeEnv('CORS_ORIGIN', 'http://localhost:5173'));
  },
  get corsOrigin() {
    return this.corsOrigins[0] || 'http://localhost:5173';
  },
  get allowSelfRegister() {
    return readRuntimeEnv('ALLOW_SELF_REGISTER', '') === 'true';
  },
  get openaiApiKey() {
    return readRuntimeEnv('OPENAI_API_KEY', '');
  },
  get openaiModel() {
    return readRuntimeEnv('OPENAI_MODEL', 'gpt-4o-mini') || 'gpt-4o-mini';
  },
  get supabaseUrl() {
    return readRuntimeEnv('SUPABASE_URL', '').replace(/\/+$/, '');
  },
  get supabaseServiceRoleKey() {
    return readRuntimeEnv('SUPABASE_SERVICE_ROLE_KEY', '');
  },
  get supabaseStorageBucket() {
    return readRuntimeEnv('SUPABASE_STORAGE_BUCKET', 'lms-files') || 'lms-files';
  },
};

export function validateStartupEnv() {
  if (!env.databaseUrl) {
    throw new Error('Thiếu biến môi trường DATABASE_URL trong backend/.env');
  }
  if (!env.jwtSecret || env.jwtSecret.length < 32) {
    throw new Error('JWT_SECRET phải có độ dài tối thiểu 32 ký tự trong backend/.env');
  }
}
