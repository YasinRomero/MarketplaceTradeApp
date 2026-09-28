import { z } from "zod";

export const CategorySchema = z.object({
	id: z.union([z.number(), z.string()]),
	nombre: z.string(),
	descripcion: z.string().optional(),
	estaActivo: z.boolean(),
	creadoEn: z.string(),
});

export const CategoriesSchema = z.array(CategorySchema);

export type CategoryType = z.infer<typeof CategorySchema>;
