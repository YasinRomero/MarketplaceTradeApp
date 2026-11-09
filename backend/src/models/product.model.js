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
      await tx.productoAtributo.deleteMany({ where: { productoId: id } });
      await tx.productoImagen.deleteMany({ where: { productoId: id } });

      return tx.producto.update({
        where: { id },
        data: {
          ...data,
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

  async hasFinalizedExchange(id) {
    const count = await prisma.intercambio.count({
      where: {
        estado: "FINALIZADO",
        solicitudIntercambio: {
          is: {
            OR: [
              { productoSolicitadoId: id },
              { productoOfrecidoId: id }
            ]
          }
        }
      }
    });
    return count > 0;
  },

  async setVisibility(id, estaVisible) {
    const result = await prisma.producto.updateMany({
      where: { id, estado: "DISPONIBLE" },
      data: { estaVisible }
    });
    if (!result.count) {
      throw new Error("PRODUCT_NOT_AVAILABLE");
    }
    return this.get(id);
  }
};
