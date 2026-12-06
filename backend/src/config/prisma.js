import pg from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { getRequestContext } from './requestContext.js';

const globalForPrisma = globalThis;

function getNodePrismaClient() {
  if (!globalForPrisma.__lmsPrisma) {
    const isDev = typeof process !== 'undefined' && process.env?.NODE_ENV === 'development';
    globalForPrisma.__lmsPrisma = new PrismaClient({
      log: isDev ? ['warn', 'error'] : ['error'],
    });
  }
  return globalForPrisma.__lmsPrisma;
}

function getActivePrismaClient() {
  return getRequestContext()?.prisma || getNodePrismaClient();
}

/**
 * Tạo PrismaClient gắn với Cloudflare Hyperdrive cho mỗi request trên Workers.
 */
export function createHyperdrivePrisma(connectionString) {
  const pool = new pg.Pool({
    connectionString,
    max: 5,
  });
  const adapter = new PrismaPg(pool);
  const client = new PrismaClient({
    adapter,
    log: ['error'],
  });

  return {
    prisma: client,
    dispose: async () => {
      await client.$disconnect().catch(() => {});
      await pool.end().catch(() => {});
    },
  };
}

export const prisma = new Proxy(
  {},
  {
    get(_target, prop) {
      const client = getActivePrismaClient();
      const value = Reflect.get(client, prop, client);
      return typeof value === 'function' ? value.bind(client) : value;
    },
  },
);
