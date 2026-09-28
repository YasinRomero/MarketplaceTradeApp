import { z } from "zod";

export const ExchangeRequestStatusSchema = z.enum(["PENDIENTE", "ACEPTADA", "RECHAZADA", "RETIRADA"]);
export const ExchangeStatusSchema = z.enum(["ACTIVO", "FINALIZADO", "CANCELADO"]);

export const ExchangeRequestSchema = z.object({
	id: z.number().int().positive(),
	usuarioSolicitanteId: z.number().int().positive(),
	productoSolicitadoId: z.number().int().positive(),
	productoOfrecidoId: z.number().int().positive(),
	estado: ExchangeRequestStatusSchema,
	creadoEn: z.string(),
	actualizadoEn: z.string().nullable(),
});

export const ExchangeSchema = z.object({
	id: z.number().int().positive(),
	solicitudIntercambioId: z.number().int().positive(),
	propietarioId: z.number().int().positive(),
	solicitanteId: z.number().int().positive(),
	sedePropietarioId: z.number().int().positive(),
	sedeSolicitanteId: z.number().int().positive(),
	estado: ExchangeStatusSchema,
	confirmacionPropietario: z.boolean(),
	confirmacionSolicitante: z.boolean(),
	confirmadoPropietarioEn: z.string().nullable(),
	confirmadoSolicitanteEn: z.string().nullable(),
	finalizadoEn: z.string().nullable(),
	canceladoEn: z.string().nullable(),
	creadoEn: z.string(),
});

export type ExchangeRequestStatusType = z.infer<typeof ExchangeRequestStatusSchema>;
export type ExchangeStatusType = z.infer<typeof ExchangeStatusSchema>;
export type ExchangeRequestType = z.infer<typeof ExchangeRequestSchema>;
export type ExchangeType = z.infer<typeof ExchangeSchema>;
