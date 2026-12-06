import { env, validateStartupEnv } from './config/env.js';
import { prisma } from './config/prisma.js';
import { createApp } from './app.js';

validateStartupEnv();

const app = createApp();

const server = app.listen(env.port, () => {
  console.log(`LMS Backend đang chạy tại http://localhost:${env.port}`);
});

async function shutdown() {
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
