import { z } from "zod";

export const CampusSchema = z.object({
	id: z.number().positive(),
	nombre: z.string(),
	direccion: z.string().optional(),
	estaActivo: z.boolean(),
	creadoEn: z.string(),
});

export const CampusesSchema = z.array(CampusSchema);

// F-19/F-21: alta y actualización de sedes institucionales desde la interfaz I12 del administrador.
export const CampusFormSchema = z.object({
	nombre: z.string().trim().min(2, "Ingresa el nombre de la sede."),
	direccion: z.string().trim().min(1, "Ingresa la dirección de la sede."),
});

export type CampusFormType = z.infer<typeof CampusFormSchema>;
export type CampusType = z.infer<typeof CampusSchema>;
