import { z } from "zod";

export type ApiId = number | string;

export const ApiIdSchema = z.union([z.number(), z.string()]);
export const ProductStatusSchema = z.enum(["DISPONIBLE", "RESERVADO", "INTERCAMBIADO"]);

export const ProductAttributeSchema = z.object({
	id: ApiIdSchema,
	productoId: ApiIdSchema,
	nombre: z.string(),
	valor: z.string(),
	creadoEn: z.string(),
});

export const ProductImageSchema = z.object({
	id: ApiIdSchema,
	productoId: ApiIdSchema,
	url: z.url(),
	orden: z.number().int().optional(),
	creadoEn: z.string(),
});

export const ProductSchema = z.object({
	id: ApiIdSchema,
	usuarioId: ApiIdSchema,
	categoriaId: ApiIdSchema,
	sedeId: ApiIdSchema,
	titulo: z.string(),
	descripcion: z.string(),
	estado: ProductStatusSchema,
	estaVisible: z.boolean(),
	nivelDemanda: z.enum(["NORMAL", "ALTA"]).optional(),
	soloMismaCategoria: z.boolean().default(false),
	creadoEn: z.string(),
	actualizadoEn: z.string().nullable(),
	atributos: z.array(ProductAttributeSchema).optional(),
	imagenes: z.array(ProductImageSchema).optional(),
	categoria: z.object({ id: ApiIdSchema, nombre: z.string() }).passthrough().optional(),
	sede: z.object({ id: ApiIdSchema, nombre: z.string() }).passthrough().optional(),
	usuario: z.object({ id: ApiIdSchema, nombres: z.string(), apellidos: z.string(), sedeId: ApiIdSchema }).passthrough().optional(),
});

export const PublicationAttributeSchema = z.object({
	nombre: z.string().trim().min(1, "Ingresa el nombre del atributo."),
	valor: z.string().trim().min(1, "Ingresa el valor del atributo."),
});

export const PublicationFormSchema = z.object({
	titulo: z.string().trim().min(3, "El título debe tener al menos 3 caracteres."),
	descripcion: z.string().trim().min(10, "La descripción debe tener al menos 10 caracteres."),
	categoriaId: z
		.union([z.number(), z.string().regex(/^\d+$/, "Selecciona una categoría activa.")], {
			error: "Selecciona una categoría activa.",
		})
		.transform((value) => Number(value))
		.refine((value) => Number.isInteger(value) && value > 0, {
			message: "Selecciona una categoría activa.",
		}),
	// RN-04: Preferencia de categoría seleccionada al publicar o editar.
	soloMismaCategoria: z.boolean().default(false),
	atributos: z.array(PublicationAttributeSchema).optional().default([]),
	imagenes: z.array(z.string().trim().url("Ingresa una URL de imagen válida.")).optional().default([]),
});

export type ProductStatusType = z.infer<typeof ProductStatusSchema>;
export type ProductType = z.infer<typeof ProductSchema>;
export type ProductAttributeType = z.infer<typeof ProductAttributeSchema>;
export type ProductImageType = z.infer<typeof ProductImageSchema>;
export type PublicationFormType = z.infer<typeof PublicationFormSchema>;
