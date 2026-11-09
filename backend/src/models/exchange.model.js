import { prisma } from "../config/prisma.js";
import { HttpError } from "../utils/http-error.js";
import { getPendingRequestCapacity } from "../utils/participation-rule.js";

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
      // RN-01: Revisar primero solicitudes de prioridad CERCANA.
      orderBy: [{ prioridad: "asc" }, { creadoEn: "desc" }]
    });
  },

  // RN-03: Consulta del cupo de solicitudes pendientes por nivel.
  async pendingRequestCapacity(userId) {
    const [user, pendientes] = await Promise.all([
      prisma.usuario.findUnique({ where: { id: userId }, select: { nivelParticipacion: true } }),
      prisma.solicitudIntercambio.count({ where: { usuarioSolicitanteId: userId, estado: "PENDIENTE" } })
    ]);
    if (!user) throw new HttpError(404, "Usuario no encontrado.");
    return getPendingRequestCapacity(user.nivelParticipacion, pendientes);
  },

  createRequest(data) {
    return prisma.$transaction(async tx => {
      // RN-03: Validación atómica del límite de solicitudes concurrentes.
      const [user] = await tx.$queryRaw`SELECT "nivelParticipacion" FROM "Usuario" WHERE "id" = ${data.usuarioSolicitanteId} FOR UPDATE`;
      if (!user) throw new HttpError(404, "Usuario no encontrado.");

      const pendientes = await tx.solicitudIntercambio.count({
        where: { usuarioSolicitanteId: data.usuarioSolicitanteId, estado: "PENDIENTE" }
      });
      const cupo = getPendingRequestCapacity(user.nivelParticipacion, pendientes);
      if (cupo.disponibles === 0) {
        throw new HttpError(409, `Alcanzaste el límite de ${cupo.limite} solicitudes pendientes para tu nivel ${cupo.nivelParticipacion}. Retira una solicitud o espera que se resuelva.`);
      }

      const request = await tx.solicitudIntercambio.create({ data, include: requestInclude });
      await this.refreshDemand(tx, data.productoSolicitadoId);
      return request;
    });
  },
  // RN-02: Demanda ALTA desde tres solicitudes pendientes.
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
      // RN-04: Validar la preferencia vigente al aceptar una propuesta.
      if (requestedProduct.soloMismaCategoria && requestedProduct.categoriaId !== offeredProduct.categoriaId) {
        throw new HttpError(409, "Esta publicación solo acepta productos de la misma categoría.");
      }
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

        // RN-03: Ascenso a FRECUENTE tras el tercer intercambio finalizado.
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
