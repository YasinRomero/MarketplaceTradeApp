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
	prioridad: z.enum(["NORMAL", "CERCANA"]).optional(),
	creadoEn: z.string(),
	actualizadoEn: z.string().nullable(),
});

// F-10: datos que el solicitante envía al proponer un intercambio desde el detalle del producto.
export const ExchangeProposalFormSchema = z.object({
	productoSolicitadoId: ApiIdSchema,
	productoOfrecidoId: ApiIdSchema,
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

export type ExchangeRequestType = z.infer<typeof ExchangeRequestSchema>;
export type ExchangeType = z.infer<typeof ExchangeSchema>;
export type ExchangeProposalFormType = z.infer<typeof ExchangeProposalFormSchema>;