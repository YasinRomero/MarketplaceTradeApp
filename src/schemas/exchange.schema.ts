import { z } from "zod";
import { ApiIdSchema } from "./product.schema";


export const ExchangeRequestStatusSchema = z.enum(["PENDIENTE", "ACEPTADA", "RECHAZADA", "RETIRADA"]);
export const ExchangeStatusSchema = z.enum(["ACTIVO", "FINALIZADO", "CANCELADO"]);

export const ExchangeRequestSchema = z.object({
	id: ApiIdSchema,
	usuarioSolicitanteId: ApiIdSchema,
	productoSolicitadoId: ApiIdSchema,
	productoOfrecidoId: ApiIdSchema,
	estado: ExchangeRequestStatusSchema,
	creadoEn: z.string(),
	actualizadoEn: z.string().nullable(),
});

export const ExchangeSchema = z.object({
	id: ApiIdSchema,
	solicitudIntercambioId: ApiIdSchema,
	propietarioId: ApiIdSchema,
	solicitanteId: ApiIdSchema,
	sedePropietarioId: ApiIdSchema,
	sedeSolicitanteId: ApiIdSchema,
	estado: ExchangeStatusSchema,
	confirmacionPropietario: z.boolean(),
	confirmacionSolicitante: z.boolean(),
	confirmadoPropietarioEn: z.string().nullable(),
	confirmadoSolicitanteEn: z.string().nullable(),
	finalizadoEn: z.string().nullable(),
	canceladoEn: z.string().nullable(),
	creadoEn: z.string(),
});