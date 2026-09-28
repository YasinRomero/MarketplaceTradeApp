import { InputWithLabel } from "@/components/common/InputWithLabel";
import { Message } from "@/components/common/Message";
import { School, VerifiedUser } from "@/components/icons";
import { ButtonOutline, ButtonRounded } from "@/components/ui/Button";
import { InputSelect } from "@/components/ui/InputSelect";
import { Api } from "@/lib/api";
import { createDemoToken } from "@/lib/jwt";
import { logger } from "@/lib/logger";
import { FieldErrors, getFieldErrors } from "@/lib/utils";
import { RegistrationSchema, UserSessionSchema, UserType } from "@/schemas/auth.schema";
import { useAuthStore } from "@/stores/auth.store";
import { boxShadows, colors, radius, responsive, spacing, typography } from "@/theme";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { z } from "zod";

interface Sede {
	id: number;
	nombre: string;
	estaActivo: boolean;
}

interface RegistrationPayload {
	sedeId: number;
	nombres: string;
	apellidos: string;
	correo: string;
	contrasenaHash: string;
	rol: string;
	estaActivo: boolean;
	creadoEn: string;
}

export function RegisterSection() {
	const router = useRouter();
	const { width } = useWindowDimensions();
	const isTabletDown = responsive.isTabletDown(width);

	const setSession = useAuthStore((state) => state.setSession);
	const [correo, setCorreo] = useState("");
	const [contrasena, setContrasena] = useState("");
	const [nombres, setNombres] = useState("");
	const [apellidos, setApellidos] = useState("");
	const [sedeId, setSedeId] = useState(0);
	const [campuses, setCampuses] = useState<Sede[]>([]);
	const [isLoadingCampuses, setIsLoadingCampuses] = useState(true);
	const [campusError, setCampusError] = useState<string | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		const loadCampuses = async () => {
			logger.info("Cargando sedes activas para el registro");
			setIsLoadingCampuses(true);
			setCampusError(null);

			try {
				const campuses = await Api<Sede[]>("/sedes");
				setCampuses(campuses);
				logger.info(`Sedes activas cargadas: ${campuses.length}`);
			} catch (loadError) {
				const message = loadError instanceof Error ? loadError.message : "No se pudieron cargar las sedes.";
				setCampusError(message);
				logger.error("No se pudieron cargar las sedes para el registro", loadError);
			} finally {
				setIsLoadingCampuses(false);
			}
		};

		loadCampuses();
	}, []);

	const selectedCampusName = useMemo(() => {
		return campuses.find((campus) => campus.id === sedeId)?.nombre ?? "Selecciona una sede";
	}, [campuses, sedeId]);

	const handleRegistration = async () => {
		if (isSubmitting) return;

		setError(null);

		const validation = RegistrationSchema.safeParse({
			nombres,
			apellidos,
			correo,
			contrasena,
			sedeId,
		});

		if (!validation.success) {
			const flattened = z.flattenError(validation.error);
			setFieldErrors(getFieldErrors(flattened.fieldErrors));
			return;
		}

		if (!campuses.some((campus) => campus.id === validation.data.sedeId)) {
			setFieldErrors({ sedeId: "Selecciona una sede activa." });
			return;
		}

		setFieldErrors({});
		setIsSubmitting(true);

		logger.info(`Intento de registro: ${validation.data.correo}`);

		try {
			const existingUsers = await Api<UserType[]>(
				`/usuarios?correo=${encodeURIComponent(validation.data.correo)}`,
			);

			if (existingUsers.length > 0) {
				setError("Ya existe una cuenta con este correo institucional.");
				logger.warn(`Registro rechazado porque el correo ya está registrado: ${validation.data.correo}`);
				return;
			}

			const payload: RegistrationPayload = {
				sedeId: validation.data.sedeId,
				nombres: validation.data.nombres,
				apellidos: validation.data.apellidos,
				correo: validation.data.correo,
				contrasenaHash: validation.data.contrasena,
				rol: "USUARIO",
				estaActivo: true,
				creadoEn: new Date().toISOString(),
			};

			const createdUser = await Api<UserType>("/usuarios", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(payload),
			});

			const sessionUser = UserSessionSchema.parse(createdUser);
			setSession(sessionUser, createDemoToken(sessionUser));

			logger.info(`Usuario registrado: ${createdUser.correo}`);
			router.replace("/marketplace");
		} catch (registrationError) {
			const message = registrationError instanceof Error ? registrationError.message : "No se pudo registrar.";
			setError(message);
			logger.error("Falló el registro", registrationError);
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<View style={[styles.section, isTabletDown && styles.mobileSection]}>
			<View style={[styles.card, isTabletDown && styles.mobileCard]}>
				<View style={styles.brandIcon}>
					<School size={28} color={colors.action.primary} />
				</View>

				<View style={styles.titleBlock}>
					<Text style={styles.title}>Crea tu cuenta</Text>
				</View>

				<Text style={styles.description}>Regístrate como miembro de la comunidad institucional.</Text>

				<InputWithLabel
					label="Nombres"
					value={nombres}
					onChangeText={(value) => {
						setNombres(value);
						setFieldErrors((current) => ({ ...current, nombres: undefined }));
					}}
					placeholder="Ana"
					autoCapitalize="words"
					alert={fieldErrors.nombres}
				/>

				<InputWithLabel
					label="Apellidos"
					value={apellidos}
					onChangeText={(value) => {
						setApellidos(value);
						setFieldErrors((current) => ({ ...current, apellidos: undefined }));
					}}
					placeholder="Torres"
					autoCapitalize="words"
					alert={fieldErrors.apellidos}
				/>

				<InputWithLabel
					label="Correo institucional"
					value={correo}
					onChangeText={(value) => {
						setCorreo(value);
						setFieldErrors((current) => ({ ...current, correo: undefined }));
					}}
					placeholder="UserType@utp.edu.pe"
					autoCapitalize="none"
					keyboardType="email-address"
					alert={fieldErrors.correo}
				/>

				<InputWithLabel
					label="Contraseña"
					value={contrasena}
					onChangeText={(value) => {
						setContrasena(value);
						setFieldErrors((current) => ({ ...current, contrasena: undefined }));
					}}
					placeholder="Mínimo 6 caracteres"
					secureTextEntry
					alert={fieldErrors.contrasena}
				/>

				<View style={styles.selectField}>
					<Text style={styles.fieldLabel}>Sede</Text>

					<InputSelect
						value={selectedCampusName}
						options={campuses.map((campus) => campus.nombre)}
						variant="outline"
						disabled={isLoadingCampuses || Boolean(campusError)}
						onChange={(name) => {
							const campus = campuses.find((item) => item.nombre === name);

							setSedeId(campus ? Number(campus.id) : 0);
							setFieldErrors((current) => ({ ...current, sedeId: undefined }));
						}}
						containerStyle={styles.userSelect}
					/>

					{isLoadingCampuses && <Text style={styles.helperText}>Cargando sedes activas...</Text>}

					{fieldErrors.sedeId && <Text style={styles.errorText}>{fieldErrors.sedeId}</Text>}

					{campusError && <Text style={styles.errorText}>{campusError}</Text>}
				</View>

				{error && <Message title="No se pudo registrar" message={error} />}

				<ButtonRounded
					disabled={isSubmitting || isLoadingCampuses || Boolean(campusError)}
					onPress={handleRegistration}
					style={styles.providerButton}
				>
					{isSubmitting ? "Procesando..." : "Crear cuenta"}
				</ButtonRounded>

				<ButtonOutline
					disabled={isSubmitting}
					onPress={() => router.push("/auth/login")}
					style={styles.providerButton}
				>
					Volver a iniciar sesión
				</ButtonOutline>

				<Message
					icon={
						<View style={styles.messageIcon}>
							<VerifiedUser size={16} color={colors.action.primary} />
						</View>
					}
					title="ENTORNO SEGURO"
					message="Acceso restringido a estudiantes, docentes y personal con correo institucional activo."
					style={styles.securityMessage}
				/>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	section: {
		width: "100%",
		alignItems: "center",
		justifyContent: "center",
		paddingVertical: 96,
		backgroundColor: colors.background.surface,
	},
	card: {
		width: "100%",
		maxWidth: 450,
		padding: 40,
		gap: spacing.md,
		alignItems: "center",
		backgroundColor: colors.background.surface,
		borderWidth: 1,
		borderColor: colors.border.default,
		borderRadius: radius.xl + spacing.sm,
		boxShadow: boxShadows.default,
		elevation: 1,
	},
	brandIcon: {
		width: 58,
		height: 58,
		alignItems: "center",
		justifyContent: "center",
		backgroundColor: colors.card.red.background,
		borderWidth: 1,
		borderColor: colors.card.red.transparent,
		borderRadius: radius.xl,
	},
	titleBlock: {
		paddingTop: spacing.sm,
	},
	title: {
		fontFamily: typography.family,
		fontSize: 30,
		lineHeight: 38,
		fontWeight: typography.weight.bold,
		textAlign: "center",
		color: colors.text.primary,
	},
	description: {
		maxWidth: 307,
		paddingBottom: spacing.sm,
		fontFamily: typography.family,
		fontSize: typography.size.base,
		lineHeight: 20,
		textAlign: "center",
		color: colors.text.secondary,
	},
	providerButton: {
		width: "100%",
	},
	selectField: {
		width: "100%",
		alignSelf: "stretch",
		gap: spacing.xs,
	},
	fieldLabel: {
		fontFamily: typography.family,
		fontSize: typography.size.sm,
		fontWeight: typography.weight.semibold,
		color: colors.text.primary,
	},
	userSelect: {
		width: "100%",
	},
	helperText: {
		fontFamily: typography.family,
		fontSize: typography.size.xs,
		color: colors.text.secondary,
	},
	errorText: {
		fontFamily: typography.family,
		fontSize: typography.size.xs,
		color: colors.card.red.foreground,
	},
	securityMessage: {
		width: "100%",
		padding: spacing.md,
	},
	messageIcon: {
		width: 24,
		height: 24,
		alignItems: "center",
		justifyContent: "center",
		backgroundColor: colors.card.red.background,
		borderRadius: radius.md,
	},
	mobileSection: {
		paddingHorizontal: spacing.md,
	},
	mobileCard: {
		paddingHorizontal: spacing.lg,
	},
});
