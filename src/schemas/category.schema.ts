import { z } from "zod";

export const CategorySchema = z.object({
	id: z.number().positive(),
	nombre: z.string(),
	descripcion: z.string().optional(),
	estaActivo: z.boolean(),
	creadoEn: z.string(),
});

export const CategoriesSchema = z.array(CategorySchema);

// F-15/F-17: alta y actualización de categorías desde la interfaz I11 del administrador.
export const CategoryFormSchema = z.object({
	nombre: z.string().trim().min(2, "Ingresa el nombre de la categoría."),
	descripcion: z.string().trim().min(1, "Ingresa una descripción de la categoría."),
});

export type CategoryFormType = z.infer<typeof CategoryFormSchema>;
export type CategoryType = z.infer<typeof CategorySchema>;
