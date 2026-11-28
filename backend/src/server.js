import http from "node:http";
import { Server as SocketServer } from "socket.io";
import { app } from "./app.js";
import { env, corsOrigins } from "./config/env.js";
import { checkDatabase, prisma } from "./config/prisma.js";
import { createMetricsServer } from "./monitoring/server.js";
import { registerChatSocket } from "./sockets/chat.socket.js";
import { logger } from "./utils/logger.js";

const server = http.createServer(app);
const metricsServer = createMetricsServer(checkDatabase);

const io = new SocketServer(server, {
  cors: {
    origin: corsOrigins,
    credentials: true
  }
});

registerChatSocket(io);

server.listen(env.PORT, () => {
  logger.info({ event: "server.started", port: env.PORT, corsOrigins }, "INTIDO API listening");
});

metricsServer.listen(env.METRICS_PORT, env.METRICS_HOST, () => {
  logger.info({ event: "monitoring.started", port: env.METRICS_PORT }, "Metrics listener ready");
});

let shuttingDown = false;
const shutdown = async (exitCode = 0) => {
  if (shuttingDown) return;
  shuttingDown = true;
  const deadline = setTimeout(() => process.exit(1), 10000);
  deadline.unref();

  try {
    await Promise.all([
      new Promise(resolve => io.close(resolve)),
      new Promise(resolve => metricsServer.close(resolve))
    ]);
    await prisma.$disconnect();
    process.exit(exitCode);
  } catch (error) {
    logger.error({ err: error }, "Shutdown failed");
    process.exit(1);
  }
};

for (const listener of [server, metricsServer]) {
  listener.on("error", error => {
    logger.error({ err: error }, "HTTP listener failed");
    void shutdown(1);
  });
}

process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());
