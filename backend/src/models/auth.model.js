import { prisma } from "../config/prisma.js";

export const AuthModel = {
  findUserByEmail(correo) {
    return prisma.usuario.findUnique({
      where: { correo },
      include: { sede: true }
    });
  },

  findUserById(id) {
    return prisma.usuario.findUnique({
      where: { id },
      include: { sede: true }
    });
  },

  createUser(data) {
    return prisma.usuario.create({
      data,
      include: { sede: true }
    });
  },

  updateUser(id, data) {
    return prisma.usuario.update({
      where: { id },
      data,
      include: { sede: true }
    });
  }
};
