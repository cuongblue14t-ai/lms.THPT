import 'dotenv/config';

const rawCorsOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';
const corsOrigins = rawCorsOrigin
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
  corsOrigin: corsOrigins[0] || 'http://localhost:5173',
  corsOrigins,
  allowSelfRegister: process.env.ALLOW_SELF_REGISTER === 'true',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
};

export function validateStartupEnv() {
  if (!env.databaseUrl) {
    throw new Error('Thiếu biến môi trường DATABASE_URL trong backend/.env');
  }
  if (!env.jwtSecret || env.jwtSecret.length < 32) {
    throw new Error('JWT_SECRET phải có độ dài tối thiểu 32 ký tự trong backend/.env');
  }
}
