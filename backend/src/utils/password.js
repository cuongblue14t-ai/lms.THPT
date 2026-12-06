import crypto from 'node:crypto';

const PBKDF2_PREFIX = 'pbkdf2$sha256';
const DEFAULT_ITERATIONS = 100000;
const SALT_BYTES = 16;
const HASH_BITS = 256;

const textEncoder = new TextEncoder();

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex) {
  if (!hex || hex.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(hex)) {
    return null;
  }
  const result = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    result[i / 2] = Number.parseInt(hex.slice(i, i + 2), 16);
  }
  return result;
}

async function derivePbkdf2Bits(plainPassword, saltBytes, iterations) {
  const keyMaterial = await globalThis.crypto.subtle.importKey(
    'raw',
    textEncoder.encode(plainPassword),
    { name: 'PBKDF2' },
    false,
    ['deriveBits'],
  );

  const bits = await globalThis.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    HASH_BITS,
  );

  return new Uint8Array(bits);
}

/**
 * Băm mật khẩu bằng Web Crypto PBKDF2-SHA256 để chạy nhanh trong giới hạn CPU của Cloudflare Workers Free.
 */
export async function hashPassword(plainPassword) {
  const saltBytes = globalThis.crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const derivedBytes = await derivePbkdf2Bits(plainPassword, saltBytes, DEFAULT_ITERATIONS);
  return `${PBKDF2_PREFIX}$${DEFAULT_ITERATIONS}$${bytesToHex(saltBytes)}$${bytesToHex(derivedBytes)}`;
}

/**
 * Kiểm tra mật khẩu đầu vào với chuỗi băm PBKDF2 theo so sánh hằng số thời gian.
 */
export async function verifyPassword(plainPassword, passwordHash) {
  if (typeof plainPassword !== 'string' || typeof passwordHash !== 'string') {
    return false;
  }

  const parts = passwordHash.split('$');
  if (parts.length !== 5 || `${parts[0]}$${parts[1]}` !== PBKDF2_PREFIX) {
    return false;
  }

  const iterations = Number.parseInt(parts[2], 10);
  const saltBytes = hexToBytes(parts[3]);
  const expectedBytes = hexToBytes(parts[4]);

  if (!Number.isInteger(iterations) || iterations <= 0 || !saltBytes || !expectedBytes) {
    return false;
  }

  const derivedBytes = await derivePbkdf2Bits(plainPassword, saltBytes, iterations);
  if (derivedBytes.length !== expectedBytes.length) {
    return false;
  }

  return crypto.timingSafeEqual(derivedBytes, expectedBytes);
}
