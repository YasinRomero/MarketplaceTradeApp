import { prisma } from "../config/prisma.js";

export const CatalogModel = {
  listCampuses(activeOnly = false) {
    return prisma.sede.findMany({
      where: activeOnly ? { estaActivo: true } : undefined,
      orderBy: { nombre: "asc" }
    });
  },

  getCampus(id) {
    return prisma.sede.findUnique({ where: { id } });
  },

  createCampus(data) {
    return prisma.sede.create({ data });
  },

  updateCampus(id, data) {
    return prisma.sede.update({ where: { id }, data });
  },

  listCategories(activeOnly = false) {
    return prisma.categoria.findMany({
      where: activeOnly ? { estaActivo: true } : undefined,
      orderBy: { nombre: "asc" }
    });
  },

  getCategory(id) {
    return prisma.categoria.findUnique({ where: { id } });
  },

  createCategory(data) {
    return prisma.categoria.create({ data });
  },

  updateCategory(id, data) {
    return prisma.categoria.update({ where: { id }, data });
  },

  listUsers() {
    return prisma.usuario.findMany({
      select: {
        id: true,
        sedeId: true,
        nombres: true,
        apellidos: true,
        correo: true,
        rol: true,
        estaActivo: true,
        creadoEn: true,
        actualizadoEn: true,
        sede: true
      },
      orderBy: { creadoEn: "desc" }
    });
  },

  updateUserStatus(id, estaActivo) {
    return prisma.usuario.update({
      where: { id },
      data: { estaActivo },
      select: {
        id: true,
        sedeId: true,
        nombres: true,
        apellidos: true,
        correo: true,
        rol: true,
        estaActivo: true,
        creadoEn: true,
        actualizadoEn: true
      }
    });
  }
};
