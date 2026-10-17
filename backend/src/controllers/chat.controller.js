import { z } from "zod";
import { ChatModel } from "../models/chat.model.js";
import { HttpError } from "../utils/http-error.js";

const idSchema = z.coerce.number().int().positive();

const ensureParticipant = (conversation, userId) => {
  if (![conversation.intercambio.propietarioId, conversation.intercambio.solicitanteId].includes(userId)) {
    throw new HttpError(403, "No participas en esta conversación.");
  }
};

export const ChatController = {
  async getConversation(req, res, next) {
    try {
      const conversation = await ChatModel.getConversation(idSchema.parse(req.params.id));
      if (!conversation) throw new HttpError(404, "Conversación no encontrada.");
      ensureParticipant(conversation, req.auth.userId);
      res.json(conversation);
    } catch (error) {
      next(error);
    }
  }
};
