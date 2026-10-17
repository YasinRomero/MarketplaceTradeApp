import { prisma } from "../config/prisma.js";

export const ChatModel = {
  getConversation(id) {
    return prisma.conversacion.findUnique({
      where: { id },
      include: {
        intercambio: true,
        mensajes: {
          include: {
            autor: {
              select: { id: true, nombres: true, apellidos: true }
            }
          },
          orderBy: { creadoEn: "asc" }
        }
      }
    });
  },

  createMessage(conversacionId, autorId, contenido) {
    return prisma.mensaje.create({
      data: { conversacionId, autorId, contenido },
      include: {
        autor: {
          select: { id: true, nombres: true, apellidos: true }
        }
      }
    });
  }
};
