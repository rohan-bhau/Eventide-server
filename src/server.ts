import { createApp } from "./app";
import { env } from "./config/env";
import { prisma } from "./config/prisma";

const app = createApp();

const server = app.listen(env.PORT, () => {
  process.stdout.write(
    `Eventide server running on http://localhost:${env.PORT} (${env.NODE_ENV})\n`
  );
});

function shutdown(signal: string): void {
  process.stdout.write(`Received ${signal}. Closing HTTP server...\n`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
