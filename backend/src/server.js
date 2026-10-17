import http from "node:http";
import { Server as SocketServer } from "socket.io";
import { app } from "./app.js";
import { env, corsOrigins } from "./config/env.js";
import { prisma } from "./config/prisma.js";
import { registerChatSocket } from "./sockets/chat.socket.js";

const server = http.createServer(app);

const io = new SocketServer(server, {
  cors: {
    origin: corsOrigins,
    credentials: true
  }
});

registerChatSocket(io);

server.listen(env.PORT, () => {
  console.log(`INTIDO API listening on http://localhost:${env.PORT}`);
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
