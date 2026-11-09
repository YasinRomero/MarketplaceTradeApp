import { z } from "zod";

const institutionalEmailSchema = z
	.email("Ingresa un correo válido.")
	.toLowerCase()
	.refine((email) => email.endsWith("@utp.edu.pe"), {
		message: "Usa tu correo institucional @utp.edu.pe.",
	});

export const LoginSchema = z.object({
	correo: institutionalEmailSchema,
	contrasena: z.string().min(4, "Ingresa tu contraseña."),
});

export const RegistrationSchema = z.object({
	nombres: z.string().trim().min(2, "Ingresa tus nombres."),
	apellidos: z.string().trim().min(2, "Ingresa tus apellidos."),
	correo: institutionalEmailSchema,
	contrasena: z.string().min(6, "La contraseña debe tener al menos 6 caracteres."),
	sedeId: z.number().int().positive("Selecciona una sede activa."),
});

export const UserSchema = z.object({
	id: z.coerce.number().int().positive(),
	sedeId: z.coerce.number().int().positive(),
	nombres: z.string(),
	apellidos: z.string(),
	correo: z.email(),
	rol: z.string(),
	estaActivo: z.boolean(),
	nivelParticipacion: z.enum(["INICIAL", "FRECUENTE"]).optional(),
	creadoEn: z.string(),
	actualizadoEn: z.string().optional(),
	sede: z
		.object({
			id: z.coerce.number().int().positive(),
			nombre: z.string(),
			direccion: z.string().nullable().optional(),
			estaActivo: z.boolean(),
		})
		.optional(),
});

export const UserSessionSchema = UserSchema;
export const AuthResponseSchema = z.object({
	user: UserSchema,
	token: z.string().min(1),
});

export type LoginType = z.infer<typeof LoginSchema>;
export type RegistrationType = z.infer<typeof RegistrationSchema>;
export type UserType = z.infer<typeof UserSchema>;
export type UserSessionType = z.infer<typeof UserSessionSchema>;
export type AuthResponseType = z.infer<typeof AuthResponseSchema>;
