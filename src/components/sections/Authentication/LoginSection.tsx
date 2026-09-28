import { InputWithLabel } from "@/components/common/InputWithLabel";
import { Message } from "@/components/common/Message";
import { School, VerifiedUser } from "@/components/icons";
import { ButtonOutline, ButtonRounded } from "@/components/ui/Button";
import { Api } from "@/lib/api";
import { createDemoToken } from "@/lib/jwt";
import { logger } from "@/lib/logger";
import { FieldErrors, getFieldErrors } from "@/lib/utils";
import { LoginSchema, UserSchema, UserSessionSchema, UserType } from "@/schemas/auth.schema";
import { useAuthStore } from "@/stores/auth.store";
import { boxShadows, colors, radius, responsive, spacing, typography } from "@/theme";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { z } from "zod";

export function LoginSection() {
	const router = useRouter();
	const { width } = useWindowDimensions();
	const isTabletDown = responsive.isTabletDown(width);

	const setSession = useAuthStore((state) => state.setSession);
	const [correo, setCorreo] = useState("");
	const [contrasena, setContrasena] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
	const [error, setError] = useState<string | null>(null);

	const handleLogin = async () => {
		if (isSubmitting) return;

		setError(null);

		const validation = LoginSchema.safeParse({ correo, contrasena });

		if (!validation.success) {
			const flattened = z.flattenError(validation.error);
			setFieldErrors(getFieldErrors(flattened.fieldErrors));
			return;
		}

		setFieldErrors({});
		setIsSubmitting(true);

		logger.info(`Login attempt: ${validation.data.correo}`);

		try {
			const response = await Api<UserType[]>(`/usuarios?correo=${encodeURIComponent(validation.data.correo)}`);
			const userResult = response[0] ? UserSchema.safeParse(response[0]) : null;
			const user = userResult?.success ? userResult.data : null;
			console.log(response, UserSchema.safeParse(response[0]));

			if (!user || user.contrasenaHash !== validation.data.contrasena) {
				setError("Correo o contraseña incorrectos.");
				logger.warn(`Login rejected due to invalid credentials: ${validation.data.correo}`);
				return;
			}

			if (!user.estaActivo) {
				setError("Tu cuenta institucional está inactiva.");
				logger.warn(`Login rejected because user is inactive: ${validation.data.correo}`);
				return;
			}

			const sessionUser = UserSessionSchema.parse(user);
			setSession(sessionUser, createDemoToken(sessionUser));

			logger.info(`User logged in: ${user.correo}`);
			router.replace("/marketplace");
		} catch (loginError) {
			const message = loginError instanceof Error ? loginError.message : "No se pudo iniciar sesión.";
			setError(message);
			logger.error("Login failed", loginError);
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
					<Text style={styles.title}>Accede a la comunidad</Text>
				</View>

				<Text style={styles.description}>Ingresa con tu correo institucional para continuar.</Text>

				<InputWithLabel
					label="Correo institucional"
					value={correo}
					onChangeText={(value) => {
						setCorreo(value);
						setFieldErrors((current) => ({ ...current, correo: undefined }));
					}}
					placeholder="usuario@utp.edu.pe"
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
					placeholder="Ingresa tu contraseña"
					secureTextEntry
					alert={fieldErrors.contrasena}
				/>

				{error && <Message title="No se pudo iniciar sesión" message={error} />}

				<ButtonRounded disabled={isSubmitting} onPress={handleLogin} style={styles.providerButton}>
					{isSubmitting ? "Procesando..." : "Iniciar sesión"}
				</ButtonRounded>

				<ButtonOutline
					disabled={isSubmitting}
					onPress={() => router.push("/auth/register")}
					style={styles.providerButton}
				>
					Crear una cuenta
				</ButtonOutline>

				<Message
					icon={
						<View style={styles.messageIcon}>
							<VerifiedUser size={16} color={colors.action.primary} />
						</View>
					}
					title="Simulación académica"
					message="La sesión usa JSON Server y un token demostrativo. No representa seguridad de producción."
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
	securityMessage: {
		width: "100%",
		minHeight: 100,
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
