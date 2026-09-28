import { z } from "zod";

// Identificador de claves foráneas en JSON Server (numérico; string para ids nuevos antes de normalizar).
export type ApiId = number | string;

export const ProductStatusSchema = z.enum(["DISPONIBLE", "RESERVADO", "INTERCAMBIADO"]);

export const ProductSchema = z.object({
	id: z.number().int().positive(),
	usuarioId: z.number().int().positive(),
	categoriaId: z.number().int().positive(),
	sedeId: z.number().int().positive(),
	titulo: z.string(),
	descripcion: z.string(),
	estado: ProductStatusSchema,
	estaVisible: z.boolean(),
	creadoEn: z.string(),
	actualizadoEn: z.string().nullable(),
});

export const ProductAttributeSchema = z.object({
	id: z.number().int().positive(),
	productoId: z.number().int().positive(),
	nombre: z.string(),
	valor: z.string(),
	creadoEn: z.string(),
});

export const ProductImageSchema = z.object({
	id: z.number().int().positive(),
	productoId: z.number().int().positive(),
	url: z.url(),
	orden: z.number().int(),
	creadoEn: z.string(),
});

export const PublicationAttributeSchema = z.object({
	nombre: z.string().trim().min(1, "Ingresa el nombre del atributo."),
	valor: z.string().trim().min(1, "Ingresa el valor del atributo."),
});

export const PublicationFormSchema = z.object({
	titulo: z.string().trim().min(3, "El título debe tener al menos 3 caracteres."),
	descripcion: z.string().trim().min(10, "La descripción debe tener al menos 10 caracteres."),
	// El select del formulario entrega el id como string (ApiId | ""); lo coercemos y validamos con mensaje claro.
	categoriaId: z
		.union([z.number(), z.string().regex(/^\d+$/, "Selecciona una categoría activa.")], {
			error: "Selecciona una categoría activa.",
		})
		.transform((value) => Number(value))
		.refine((value) => Number.isInteger(value) && value > 0, {
			message: "Selecciona una categoría activa.",
		}),
	atributos: z.array(PublicationAttributeSchema).optional().default([]),
	imagenes: z.array(z.string().trim().url("Ingresa una URL de imagen válida.")).optional().default([]),
});

export type ProductStatusType = z.infer<typeof ProductStatusSchema>;
export type ProductType = z.infer<typeof ProductSchema>;
export type ProductAttributeType = z.infer<typeof ProductAttributeSchema>;
export type ProductImageType = z.infer<typeof ProductImageSchema>;
export type PublicationFormType = z.infer<typeof PublicationFormSchema>;
