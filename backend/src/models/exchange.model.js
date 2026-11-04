import { prisma } from "../config/prisma.js";

const requestInclude = {
  usuarioSolicitante: {
    select: { id: true, nombres: true, apellidos: true, sedeId: true }
  },
  productoSolicitado: { include: { imagenes: { orderBy: { orden: "asc" } } } },
  productoOfrecido: { include: { imagenes: { orderBy: { orden: "asc" } } } },
  intercambio: { include: { conversacion: true } }
};

export const ExchangeModel = {
  getRequest(id) {
    return prisma.solicitudIntercambio.findUnique({
      where: { id },
      include: requestInclude
    });
  },

  listRequestsByUser(userId) {
    return prisma.solicitudIntercambio.findMany({
      where: {
        OR: [
          { usuarioSolicitanteId: userId },
          { productoSolicitado: { usuarioId: userId } }
        ]
      },
      include: requestInclude,
      orderBy: [{ prioridad: "asc" }, { creadoEn: "desc" }]
    });
  },

  createRequest(data) {
    return prisma.$transaction(async tx => {
      const request = await tx.solicitudIntercambio.create({ data, include: requestInclude });
      await this.refreshDemand(tx, data.productoSolicitadoId);
      return request;
    });
  },
  async refreshDemand(tx, id) {
    const n = await tx.solicitudIntercambio.count({ where: { productoSolicitadoId: id, estado: "PENDIENTE" } });
    await tx.producto.update({ where: { id }, data: { nivelDemanda: n >= 3 ? "ALTA" : "NORMAL" } });
  },

  updateRequestStatus(id, estado) {
    return prisma.$transaction(async tx => {
      const request = await tx.solicitudIntercambio.update({ where: { id }, data: { estado }, include: requestInclude });
      await this.refreshDemand(tx, request.productoSolicitadoId);
      return request;
    });
  },

  acceptRequest(request) {
    return prisma.$transaction(async (tx) => {
      const requestedProduct = await tx.producto.findUnique({ where: { id: request.productoSolicitadoId } });
      const offeredProduct = await tx.producto.findUnique({ where: { id: request.productoOfrecidoId } });

      if (!requestedProduct || !offeredProduct || requestedProduct.estado !== "DISPONIBLE" || offeredProduct.estado !== "DISPONIBLE") throw new Error("PRODUCT_UNAVAILABLE");
      const result = await tx.solicitudIntercambio.updateMany({ where: { id: request.id, estado: "PENDIENTE" }, data: { estado: "ACEPTADA" } });
      if (!result.count) throw new Error("REQUEST_PROCESSED");
      await tx.solicitudIntercambio.updateMany({ where: { id: { not: request.id }, estado: "PENDIENTE", OR: [{ productoSolicitadoId: { in: [requestedProduct.id, offeredProduct.id] } }, { productoOfrecidoId: { in: [requestedProduct.id, offeredProduct.id] } }] }, data: { estado: "RECHAZADA" } });
      await this.refreshDemand(tx, requestedProduct.id);
      await this.refreshDemand(tx, offeredProduct.id);
      await tx.producto.updateMany({
        where: { id: { in: [requestedProduct.id, offeredProduct.id] } },
        data: { estado: "RESERVADO" }
      });

      const exchange = await tx.intercambio.create({
        data: {
          solicitudIntercambioId: request.id,
          propietarioId: requestedProduct.usuarioId,
          solicitanteId: request.usuarioSolicitanteId,
          sedePropietarioId: requestedProduct.sedeId,
          sedeSolicitanteId: offeredProduct.sedeId
        }
      });

      const conversation = await tx.conversacion.create({ data: { intercambioId: exchange.id } });
      return { exchange, conversation };
    });
  },

  getExchangeByRequest(requestId) {
    return prisma.intercambio.findUnique({
      where: { solicitudIntercambioId: requestId },
      include: { conversacion: true }
    });
  },

  getExchange(id) {
    return prisma.intercambio.findUnique({
      where: { id },
      include: { solicitudIntercambio: true, conversacion: true }
    });
  },

  cancelExchange(id) {
    return prisma.$transaction(async (tx) => {
      const exchange = await tx.intercambio.findUnique({
        where: { id },
        include: { solicitudIntercambio: true }
      });

      const guard = await tx.intercambio.updateMany({ where: { id, estado: "ACTIVO" }, data: { estado: "CANCELADO", canceladoEn: new Date() } });
      if (!guard.count) throw new Error("EXCHANGE_ALREADY_CLOSED");
      const updated = await tx.intercambio.findUnique({ where: { id } });

      await tx.producto.updateMany({
        where: {
          id: {
            in: [
              exchange.solicitudIntercambio.productoSolicitadoId,
              exchange.solicitudIntercambio.productoOfrecidoId
            ]
          }
        },
        data: { estado: "DISPONIBLE" }
      });

      return updated;
    });
  },

  confirmExchange(id, actor) {
    return prisma.$transaction(async (tx) => {
      const exchange = await tx.intercambio.findUnique({
        where: { id },
        include: { solicitudIntercambio: true }
      });

      const data = actor === "PROPIETARIO"
        ? { confirmacionPropietario: true, confirmadoPropietarioEn: new Date() }
        : { confirmacionSolicitante: true, confirmadoSolicitanteEn: new Date() };

      if (exchange.estado !== "ACTIVO") throw new Error("EXCHANGE_ALREADY_CLOSED");
      if (actor === "PROPIETARIO" && exchange.confirmacionPropietario || actor === "SOLICITANTE" && exchange.confirmacionSolicitante) throw new Error("ALREADY_CONFIRMED");
      const updated = await tx.intercambio.update({ where: { id }, data });

      if (updated.confirmacionPropietario && updated.confirmacionSolicitante) {
        const finalExchange = await tx.intercambio.update({
          where: { id },
          data: { estado: "FINALIZADO", finalizadoEn: new Date() }
        });

        await tx.producto.updateMany({
          where: {
            id: {
              in: [
                exchange.solicitudIntercambio.productoSolicitadoId,
                exchange.solicitudIntercambio.productoOfrecidoId
              ]
            }
          },
          data: { estado: "INTERCAMBIADO" }
        });

        for (const id of [exchange.propietarioId, exchange.solicitanteId]) {
          const n = await tx.intercambio.count({ where: { estado: "FINALIZADO", OR: [{ propietarioId: id }, { solicitanteId: id }] } });
          await tx.usuario.update({ where: { id }, data: { nivelParticipacion: n >= 3 ? "FRECUENTE" : "INICIAL" } });
        }
        return finalExchange;
      }

      return updated;
    });
  }
};
