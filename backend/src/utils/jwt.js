import crypto from 'node:crypto';
import { env } from '../config/env.js';

const UNIT_MULTIPLIERS = {
  s: 1,
  m: 60,
  h: 3600,
  d: 86400,
};

function encodeBase64Url(input) {
  const buffer = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf8');
  return buffer
    .toString('base64')
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

function decodeBase64UrlToBuffer(segment) {
  const normalized = String(segment).replaceAll('-', '+').replaceAll('_', '/');
  const padLength = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + '='.repeat(padLength), 'base64');
}

function parseExpiresInSeconds(expiresIn) {
  if (typeof expiresIn === 'number' && Number.isFinite(expiresIn)) {
    return Math.trunc(expiresIn);
  }

  const raw = String(expiresIn || '1h').trim();
  if (/^-?\d+$/.test(raw)) {
    return Number.parseInt(raw, 10);
  }

  const match = raw.match(/^(\d+)\s*([smhd])$/i);
  if (match) {
    const amount = Number.parseInt(match[1], 10);
    const unit = match[2].toLowerCase();
    return amount * UNIT_MULTIPLIERS[unit];
  }

  return 3600;
}

function computeHmacSignature(signingInput, secret) {
  return crypto.createHmac('sha256', secret).update(signingInput).digest();
}

/**
 * Ký Access Token chuẩn HS256 đồng bộ bằng node:crypto (tương thích Workers & jsonwebtoken).
 */
export function signAccessToken(user) {
  if (!env.jwtSecret || env.jwtSecret.length < 32) {
    throw new Error('JWT_SECRET chưa được cấu hình hợp lệ.');
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  const ttlSeconds = parseExpiresInSeconds(env.jwtExpiresIn);

  const headerSegment = encodeBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadSegment = encodeBase64Url(
    JSON.stringify({
      sub: user.id,
      role: user.role,
      iat: nowSeconds,
      exp: nowSeconds + ttlSeconds,
    }),
  );

  const signingInput = `${headerSegment}.${payloadSegment}`;
  const signatureSegment = encodeBase64Url(computeHmacSignature(signingInput, env.jwtSecret));
  return `${signingInput}.${signatureSegment}`;
}

/**
 * Xác thực Access Token chuẩn HS256, kiểm tra chữ ký hằng số thời gian và hạn exp.
 */
export function verifyAccessToken(token) {
  if (!env.jwtSecret || env.jwtSecret.length < 32) {
    throw new Error('JWT_SECRET chưa được cấu hình hợp lệ.');
  }
  if (typeof token !== 'string') {
    throw new Error('Invalid token format');
  }

  const parts = token.split('.');
  if (parts.length !== 3 || parts.some((part) => !part)) {
    throw new Error('Invalid JWT structure');
  }

  const [headerSegment, payloadSegment, signatureSegment] = parts;
  const header = JSON.parse(decodeBase64UrlToBuffer(headerSegment).toString('utf8'));
  if (header?.alg !== 'HS256') {
    throw new Error('Unsupported JWT algorithm');
  }

  const signingInput = `${headerSegment}.${payloadSegment}`;
  const expectedSig = computeHmacSignature(signingInput, env.jwtSecret);
  const providedSig = decodeBase64UrlToBuffer(signatureSegment);

  if (
    providedSig.length !== expectedSig.length ||
    !crypto.timingSafeEqual(providedSig, expectedSig)
  ) {
    throw new Error('Invalid token signature');
  }

  const payload = JSON.parse(decodeBase64UrlToBuffer(payloadSegment).toString('utf8'));
  const nowSeconds = Math.floor(Date.now() / 1000);

  if (typeof payload.exp === 'number' && nowSeconds >= payload.exp) {
    throw new Error('Token expired');
  }
  if (typeof payload.nbf === 'number' && nowSeconds < payload.nbf) {
    throw new Error('Token not yet active');
  }

  return payload;
}
