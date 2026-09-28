import { z } from "zod";

export const CampusSchema = z.object({
	id: z.union([z.number(), z.string()]),
	nombre: z.string(),
	direccion: z.string().optional(),
	estaActivo: z.boolean(),
	creadoEn: z.string(),
});

export const CampusesSchema = z.array(CampusSchema);

export type CampusType = z.infer<typeof CampusSchema>;
