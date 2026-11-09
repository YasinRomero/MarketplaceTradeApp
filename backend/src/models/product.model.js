import { prisma } from "../config/prisma.js";

const includeDetails = {
  categoria: true,
  sede: true,
  atributos: true,
  imagenes: { orderBy: { orden: "asc" } },
  usuario: {
    select: {
      id: true,
      nombres: true,
      apellidos: true,
      sedeId: true,
      estaActivo: true
    }
  }
};

export const ProductModel = {
  list(filters = {}) {
    const where = {};

    if (filters.usuarioId) where.usuarioId = filters.usuarioId;
    if (filters.categoriaId) where.categoriaId = filters.categoriaId;
    if (filters.sedeId) where.sedeId = filters.sedeId;
    if (filters.estado) where.estado = filters.estado;
    if (filters.estaVisible !== undefined) where.estaVisible = filters.estaVisible;
    if (filters.publicOnly) {
      where.estaVisible = true;
      where.estado = "DISPONIBLE";
      where.usuario = { estaActivo: true };
      // RN-04: Excluir publicaciones vencidas del Marketplace.
      where.AND = [{ OR: [{ fechaVencimiento: null }, { fechaVencimiento: { gt: new Date() } }] }];
    }
    if (filters.search) {
      const searchConditions = [
        { titulo: { contains: filters.search, mode: "insensitive" } },
        { descripcion: { contains: filters.search, mode: "insensitive" } }
      ];
      where.AND = [...(where.AND ?? []), { OR: searchConditions }];
    }

    return prisma.producto.findMany({
      where,
      include: includeDetails,
      orderBy: { creadoEn: "desc" }
    });
  },

  get(id) {
    return prisma.producto.findUnique({
      where: { id },
      include: includeDetails
    });
  },

  create(data, atributos, imagenes) {
    return prisma.producto.create({
      data: {
        ...data,
        // RN-05: Destacar siete días desde la tercera fotografía.
        destacadoHasta: imagenes.length >= 3 ? new Date(Date.now() + 604800000) : null,
        atributos: {
          create: atributos.map((item) => ({
            nombre: item.nombre,
            valor: item.valor
          }))
        },
        imagenes: {
          create: imagenes.map((url, index) => ({
            url,
            orden: index + 1
          }))
        }
      },
      include: includeDetails
    });
  },

  update(id, data, atributos, imagenes) {
    return prisma.$transaction(async (tx) => {
      const previous = await tx.producto.findUnique({ where: { id }, include: { imagenes: true } });
      await tx.productoAtributo.deleteMany({ where: { productoId: id } });
      await tx.productoImagen.deleteMany({ where: { productoId: id } });

      return tx.producto.update({
        where: { id },
        data: {
          ...data,
          // RN-05: Actualizar el destaque al editar fotografías.
          destacadoHasta: imagenes.length < 3 ? null : (previous.imagenes.length >= 3 ? previous.destacadoHasta : new Date(Date.now() + 604800000)),
          atributos: {
            create: atributos.map((item) => ({
              nombre: item.nombre,
              valor: item.valor
            }))
          },
          imagenes: {
            create: imagenes.map((url, index) => ({
              url,
              orden: index + 1
            }))
          }
        },
        include: includeDetails
      });
    });
  },

  hide(id) {
    return prisma.producto.update({
      where: { id },
      data: { estaVisible: false },
      include: includeDetails
    });
  }
};
