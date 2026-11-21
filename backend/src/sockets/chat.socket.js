import { ChatModel } from "../models/chat.model.js";
import { verifyAccessToken } from "../utils/jwt.js";
import { AuthModel } from "../models/auth.model.js";
import { logger } from "../utils/logger.js";
import { notifyUser } from "./marketplace-notifications.js";

const getToken = (socket) =>
  socket.handshake.auth?.token ||
  socket.handshake.headers.authorization?.replace(/^Bearer\s+/i, "");

export const registerChatSocket = (io) => {
  io.use(async (socket, next) => {
    try {
      const token = getToken(socket);
      const payload = verifyAccessToken(token);
      const user = await AuthModel.findUserById(Number(payload.sub));
      if (!user?.estaActivo) throw new Error("INACTIVE_USER");
      socket.user = { id: user.id, role: user.rol, email: user.correo };
      logger.info({ event: "socket.auth.ok", userId: user.id, socketId: socket.id }, "Authenticated Socket.IO session");
      next();
    } catch {
      logger.warn({ event: "socket.auth.failed", socketId: socket.id }, "Socket.IO authentication rejected");
      next(new Error("UNAUTHORIZED"));
    }
  });

  io.on("connection", (socket) => {
    socket.join(`user:${socket.user.id}`);
    socket.on("chat:join", async ({ conversacionId }, callback = () => {}) => {
      try {
        const conversation = await ChatModel.getConversation(Number(conversacionId));
        if (!conversation) throw new Error("NOT_FOUND");

        const exchange = conversation.intercambio;
        if (![exchange.propietarioId, exchange.solicitanteId].includes(socket.user.id)) {
          throw new Error("FORBIDDEN");
        }

        socket.join(`conversation:${conversation.id}`);
        logger.info({ event: "socket.chat.join", conversationId: conversation.id, userId: socket.user.id, socketId: socket.id }, "Joined private conversation");
        callback({ ok: true });
      } catch (error) {
        callback({ ok: false, error: error.message });
      }
    });

    socket.on("chat:send", async ({ conversacionId, contenido }, callback = () => {}) => {
      try {
        const text = String(contenido ?? "").trim();
        if (!text) throw new Error("EMPTY_MESSAGE");

        const conversation = await ChatModel.getConversation(Number(conversacionId));
        if (!conversation) throw new Error("NOT_FOUND");

        const exchange = conversation.intercambio;
        if (![exchange.propietarioId, exchange.solicitanteId].includes(socket.user.id)) {
          throw new Error("FORBIDDEN");
        }

        const message = await ChatModel.createMessage(
          conversation.id,
          socket.user.id,
          text
        );

        io.to(`conversation:${conversation.id}`).emit("chat:message", message);
        const otherUserId = exchange.propietarioId === socket.user.id ? exchange.solicitanteId : exchange.propietarioId;
        notifyUser(otherUserId, "Nuevo mensaje en INTIDO", "Tienes un mensaje sobre un intercambio.", `/chat?type=intercambio&id=${exchange.id}`);
        logger.info({ event: "socket.chat.sent", conversationId: conversation.id, messageId: message.id, userId: socket.user.id }, "Message persisted and delivered");
        callback({ ok: true, message });
      } catch (error) {
        callback({ ok: false, error: error.message });
      }
    });
  });
};
