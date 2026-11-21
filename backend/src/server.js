import http from "node:http";
import { Server as SocketServer } from "socket.io";
import { app } from "./app.js";
import { env, corsOrigins } from "./config/env.js";
import { prisma } from "./config/prisma.js";
import { registerChatSocket } from "./sockets/chat.socket.js";
import { logger } from "./utils/logger.js";
import { configureMarketplaceNotifications } from "./sockets/marketplace-notifications.js";

const server = http.createServer(app);

const io = new SocketServer(server, {
  cors: {
    origin: corsOrigins,
    credentials: true
  }
});

registerChatSocket(io);
configureMarketplaceNotifications(io);

server.listen(env.PORT, () => {
  logger.info({ event: "server.started", port: env.PORT, corsOrigins }, "INTIDO API listening");
});

const shutdown = async () => {
  io.close();
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
