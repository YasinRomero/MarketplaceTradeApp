import { z } from "zod";
import { ExchangeModel } from "../models/exchange.model.js";
import { ProductModel } from "../models/product.model.js";
import { HttpError } from "../utils/http-error.js";
import { notifyUser } from "../sockets/marketplace-notifications.js";

const idSchema = z.coerce.number().int().positive();
const requestSchema = z.object({
  productoSolicitadoId: z.coerce.number().int().positive(),
  productoOfrecidoId: z.coerce.number().int().positive()
});
const statusSchema = z.object({ estado: z.enum(["ACEPTADA", "RECHAZADA", "RETIRADA"]) });

export const ExchangeController = {
  async listMine(req, res, next) {
    try {
      res.json(await ExchangeModel.listRequestsByUser(req.auth.userId));
    } catch (error) {
      next(error);
    }
  },

  async getRequest(req, res, next) {
    try {
      const request = await ExchangeModel.getRequest(idSchema.parse(req.params.id));
      if (!request) throw new HttpError(404, "Solicitud no encontrada.");

      const isRequester = request.usuarioSolicitanteId === req.auth.userId;
      const isOwner = request.productoSolicitado.usuarioId === req.auth.userId;
      if (!isRequester && !isOwner) throw new HttpError(403, "No puedes consultar esta solicitud.");

      res.json(request);
    } catch (error) {
      next(error);
    }
  },

  // RN-03: Exposición del cupo vigente para el solicitante.
  async pendingRequestCapacity(req, res, next) {
    try {
      res.json(await ExchangeModel.pendingRequestCapacity(req.auth.userId));
    } catch (error) {
      next(error);
    }
  },

  async createRequest(req, res, next) {
    try {
      const data = requestSchema.parse(req.body);
      const [requestedProduct, offeredProduct] = await Promise.all([
        ProductModel.get(data.productoSolicitadoId),
        ProductModel.get(data.productoOfrecidoId)
      ]);

      if (!requestedProduct || !offeredProduct) throw new HttpError(404, "Uno de los productos no existe.");
      if (requestedProduct.usuarioId === req.auth.userId) throw new HttpError(400, "No puedes solicitar tu propio producto.");
      if (offeredProduct.usuarioId !== req.auth.userId) throw new HttpError(403, "El producto ofrecido no te pertenece.");
      if (!requestedProduct.estaVisible || !offeredProduct.estaVisible) throw new HttpError(409, "Publicación oculta.");
      if (!requestedProduct.usuario.estaActivo || !offeredProduct.usuario.estaActivo) throw new HttpError(409, "Usuario inactivo.");
      if (requestedProduct.estado !== "DISPONIBLE" || offeredProduct.estado !== "DISPONIBLE") {
        throw new HttpError(409, "Ambos productos deben estar disponibles.");
      }

      // RN-04: Restringir las ofertas cuando el dueño activa Solo misma categoría.
      if (requestedProduct.soloMismaCategoria && requestedProduct.categoriaId !== offeredProduct.categoriaId) {
        throw new HttpError(409, "El dueño solo acepta propuestas de la misma categoría.");
      }

      // RN-01: Prioridad por coincidencia de sede.
      const created = await ExchangeModel.createRequest({
        usuarioSolicitanteId: req.auth.userId,
        productoSolicitadoId: requestedProduct.id,
        productoOfrecidoId: offeredProduct.id,
        prioridad: req.user.sedeId === requestedProduct.sedeId ? "CERCANA" : "NORMAL"
      });
      notifyUser(requestedProduct.usuarioId, "Nueva solicitud de intercambio", "Han propuesto un intercambio por uno de tus productos.");
      res.status(201).json(created);
    } catch (error) {
      next(error);
    }
  },

  async updateRequestStatus(req, res, next) {
    try {
      const id = idSchema.parse(req.params.id);
      const { estado } = statusSchema.parse(req.body);
      const request = await ExchangeModel.getRequest(id);
      if (!request) throw new HttpError(404, "Solicitud no encontrada.");
      if (request.estado !== "PENDIENTE") throw new HttpError(409, "La solicitud ya fue procesada.");

      const isRequester = request.usuarioSolicitanteId === req.auth.userId;
      const isOwner = request.productoSolicitado.usuarioId === req.auth.userId;

      if (estado === "RETIRADA" && !isRequester) throw new HttpError(403, "Solo el solicitante puede retirar la solicitud.");
      if (["ACEPTADA", "RECHAZADA"].includes(estado) && !isOwner) {
        throw new HttpError(403, "Solo el propietario puede procesar la solicitud.");
      }

      if (estado === "ACEPTADA") {
        await ExchangeModel.acceptRequest(request);
        notifyUser(request.usuarioSolicitanteId, "Intercambio aceptado", "Tu propuesta fue aceptada. Revisa tus intercambios.");
        return res.json(await ExchangeModel.getRequest(id));
      }

      const updated = await ExchangeModel.updateRequestStatus(id, estado);
      if (estado === "RECHAZADA") {
        notifyUser(request.usuarioSolicitanteId, "Solicitud rechazada", "La otra persona rechazó tu propuesta.");
      } else if (estado === "RETIRADA") {
        notifyUser(request.productoSolicitado.usuarioId, "Solicitud retirada", "Han retirado una propuesta de intercambio.");
      }
      res.json(updated);
    } catch (error) {
      next(error);
    }
  },

  async cancelExchange(req, res, next) {
    try {
      const id = idSchema.parse(req.params.id);
      const exchange = await ExchangeModel.getExchange(id);
      if (!exchange) throw new HttpError(404, "Intercambio no encontrado.");
      if (![exchange.propietarioId, exchange.solicitanteId].includes(req.auth.userId)) {
        throw new HttpError(403, "No participas en este intercambio.");
      }
      if (exchange.estado !== "ACTIVO") throw new HttpError(409, "El intercambio no está activo.");

      res.json(await ExchangeModel.cancelExchange(id));
    } catch (error) {
      next(error);
    }
  },

  async confirmExchange(req, res, next) {
    try {
      const id = idSchema.parse(req.params.id);
      const exchange = await ExchangeModel.getExchange(id);
      if (!exchange) throw new HttpError(404, "Intercambio no encontrado.");
      if (exchange.estado !== "ACTIVO") throw new HttpError(409, "El intercambio no está activo.");

      let actor;
      if (exchange.propietarioId === req.auth.userId) actor = "PROPIETARIO";
      if (exchange.solicitanteId === req.auth.userId) actor = "SOLICITANTE";
      if (!actor) throw new HttpError(403, "No participas en este intercambio.");

      res.json(await ExchangeModel.confirmExchange(id, actor));
    } catch (error) {
      next(error);
    }
  }
};
