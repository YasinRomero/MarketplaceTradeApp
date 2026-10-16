import { ChatModel } from "../models/chat.model.js";
import { verifyAccessToken } from "../utils/jwt.js";

const getToken = (socket) =>
  socket.handshake.auth?.token ||
  socket.handshake.headers.authorization?.replace(/^Bearer\s+/i, "");

export const registerChatSocket = (io) => {
  io.use((socket, next) => {
    try {
      const token = getToken(socket);
      const payload = verifyAccessToken(token);
      socket.user = {
        id: Number(payload.sub),
        role: payload.role,
        email: payload.email
      };
      next();
    } catch {
      next(new Error("UNAUTHORIZED"));
    }
  });

  io.on("connection", (socket) => {
    socket.on("chat:join", async ({ conversacionId }, callback = () => {}) => {
      try {
        const conversation = await ChatModel.getConversation(Number(conversacionId));
        if (!conversation) throw new Error("NOT_FOUND");

        const exchange = conversation.intercambio;
        if (![exchange.propietarioId, exchange.solicitanteId].includes(socket.user.id)) {
          throw new Error("FORBIDDEN");
        }

        socket.join(`conversation:${conversation.id}`);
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
        callback({ ok: true, message });
      } catch (error) {
        callback({ ok: false, error: error.message });
      }
    });
  });
};
