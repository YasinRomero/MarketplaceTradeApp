import { Footer } from "@/components/common/Footer";
import { Header } from "@/components/common/Header";
import { HeaderSections } from "@/components/common/HeaderSections";
import { Message } from "@/components/common/Message";
import { SelectLabel } from "@/components/common/SelectLabel";
import { AccountCircle } from "@/components/icons";
import { BadgeBlack } from "@/components/ui/Badge/BadgeBlack";
import { ButtonOutline, ButtonRounded } from "@/components/ui/Button";
import { Api } from "@/lib/api";
import { logger } from "@/lib/logger";
import { requestMarketplaceNotificationPermission } from "@/lib/marketplace-notifications";
import * as Notifications from "expo-notifications";
import { UserSessionType } from "@/schemas/auth.schema";
import { useAuthStore } from "@/stores/auth.store";
import { useCatalogStore } from "@/stores/catalog.store";
import { colors, radius, responsive, spacing, typography } from "@/theme";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from "react-native";

export default function ProfileScreen() {
	const router = useRouter();
	const { width } = useWindowDimensions();
	const isTabletDown = responsive.isTabletDown(width);

	const currentUser = useAuthStore((state) => state.currentUser);
	const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
	const isHydrated = useAuthStore((state) => state.isHydrated);
	const setSession = useAuthStore((state) => state.setSession);
	const clearSession = useAuthStore((state) => state.clearSession);
	const campuses = useCatalogStore((state) => state.campuses);
	const isLoadingCatalogs = useCatalogStore((state) => state.isLoading);
	const catalogError = useCatalogStore((state) => state.error);
	const loadCatalogs = useCatalogStore((state) => state.loadCatalogs);

	const [nombres, setNombres] = useState(() => currentUser?.nombres ?? "");
	const [apellidos, setApellidos] = useState(() => currentUser?.apellidos ?? "");
	const [sedeId, setSedeId] = useState<number | null>(() => currentUser?.sedeId ?? null);
	const [isSaving, setIsSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);
	const [notificationStatus, setNotificationStatus] = useState<string | null>(null);

	useEffect(() => {
		if (isHydrated && !isAuthenticated) {
			router.replace("/auth");
		}
	}, [isAuthenticated, isHydrated, router]);

	useEffect(() => {
		loadCatalogs();
	}, [loadCatalogs]);

	// The session is restored asynchronously on a full page refresh.
	// useState initializers run only once, so sync editable fields after hydration
	// and whenever a successful profile update replaces currentUser.
	useEffect(() => {
		if (!isHydrated || !currentUser) return;

		setNombres(currentUser.nombres ?? "");
		setApellidos(currentUser.apellidos ?? "");
		setSedeId(currentUser.sedeId ?? null);
	}, [isHydrated, currentUser]);

	const otherCampuses = useMemo(
		() => campuses.filter((campus) => Number(campus.id) !== Number(currentUser?.sedeId)),
		[campuses, currentUser?.sedeId],
	);
	const selectedCampusName = useMemo(
		() => campuses.find((campus) => Number(campus.id) === Number(sedeId))?.nombre ?? "Selecciona una sede",
		[campuses, sedeId],
	);

	const fullName = currentUser ? `${currentUser.nombres} ${currentUser.apellidos}`.trim() : "Usuario";
	const initials = fullName
		.split(" ")
		.filter(Boolean)
		.map((part) => part[0])
		.slice(0, 2)
		.join("");

	const hasChanges = Boolean(
		currentUser &&
		(nombres.trim() !== currentUser.nombres.trim() ||
			apellidos.trim() !== currentUser.apellidos.trim() ||
			Number(sedeId) !== Number(currentUser.sedeId)),
	);

	const handleSaveProfile = async () => {
		if (!currentUser || isSaving || !sedeId) {
			return;
		}

		const cleanNames = nombres.trim();
		const cleanLastNames = apellidos.trim();

		if (!cleanNames) {
			setError("Ingresa tus nombres.");
			return;
		}

		if (!cleanLastNames) {
			setError("Ingresa tus apellidos.");
			return;
		}

		if (!campuses.some((campus) => Number(campus.id) === Number(sedeId))) {
			setError("Selecciona una sede activa.");
			return;
		}

		setIsSaving(true);
		setError(null);
		setSuccess(null);

		try {
			const encodedUserId = encodeURIComponent(String(currentUser.id));
			const updatedUser = await Api<UserSessionType>(`/usuarios/${encodedUserId}`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ nombres: cleanNames, apellidos: cleanLastNames, sedeId: Number(sedeId) }),
			});

			setSession(updatedUser, useAuthStore.getState().token ?? "");
			logger.info(`Perfil de usuario actualizado: ${updatedUser.correo}`);
			setSuccess("Tu perfil se actualizó correctamente.");
		} catch (saveError) {
			const message = saveError instanceof Error ? saveError.message : "No se pudo actualizar el perfil.";

			setError(message);

			logger.error("No se pudo actualizar el perfil de usuario", saveError);
		} finally {
			setIsSaving(false);
		}
	};

	const configureNotifications = async () => {
		try {
			const enabled = await requestMarketplaceNotificationPermission();
			if (enabled) {
				setNotificationStatus("Las notificaciones locales están habilitadas mientras INTIDO esté en ejecución.");
				return;
			}
			const status = await Notifications.getPermissionsAsync();
			setNotificationStatus("El permiso de notificaciones está denegado. Puedes continuar usando la aplicación.");
			if (!status.canAskAgain) {
				Alert.alert("Notificaciones bloqueadas",
					"Puedes habilitarlas desde la configuración de tu dispositivo.",
					[{ text: "Cancelar", style: "cancel" },
					 { text: "Abrir ajustes", onPress: () => void Linking.openSettings() }]);
			}
		} catch (error) {
			logger.error("Error al configurar notificaciones", error);
			setNotificationStatus("No se pudo verificar el permiso de notificaciones.");
		}
	};

	const handleSignOut = () => {
		if (currentUser) {
			logger.info(`Usuario cerró sesión: ${currentUser.correo}`);
		}

		clearSession();
		router.replace("/auth/login");
	};

	if (!isHydrated || !isAuthenticated) {
		return null;
	}

	const disabledCampus = isLoadingCatalogs || Boolean(catalogError) || isSaving || otherCampuses.length === 0;

	return (
		<ScrollView style={styles.screen} contentContainerStyle={styles.contentContainer} stickyHeaderIndices={[0]}>
			<Header />

			<View style={[styles.section, isTabletDown && styles.mobileSection]}>
				<View style={styles.container}>
					<HeaderSections size="2xl" title="Mi perfil" description="Datos de tu cuenta institucional." />

					<View style={styles.card}>
						<View style={styles.avatar}>
							<Text style={styles.avatarText}>{initials || "U"}</Text>
						</View>

						<View style={styles.info}>
							<Text style={styles.name}>{fullName}</Text>
							<Text style={styles.email}>{currentUser?.correo}</Text>
							<View style={styles.badges}>
								<BadgeBlack>{currentUser?.rol ?? "Usuario"}</BadgeBlack>
								<BadgeBlack>{currentUser?.nivelParticipacion === "FRECUENTE" ? "Participante frecuente" : "Participante inicial"}</BadgeBlack>
								<BadgeBlack>
									{campuses.find((campus) => Number(campus.id) === Number(currentUser?.sedeId))
										?.nombre ?? `Sede #${currentUser?.sedeId}`}
								</BadgeBlack>
							</View>
						</View>
					</View>

					<View style={styles.formCard}>
						<HeaderSections
							size="medium"
							icon={<AccountCircle size={12} color={colors.text.secondary} />}
							title="Editar perfil"
							description="Puedes actualizar tus nombres, apellidos y sede institucional. El correo no puede modificarse."
						/>

						<View style={styles.field}>
							<Text style={styles.label}>Nombres</Text>

							<TextInput
								value={nombres}
								onChangeText={(value) => {
									setNombres(value);
									setError(null);
									setSuccess(null);
								}}
								placeholder="Ingresa tus nombres"
								placeholderTextColor={colors.text.secondary}
								editable={!isSaving}
								style={styles.input}
							/>
						</View>

						<View style={styles.field}>
							<Text style={styles.label}>Apellidos</Text>

							<TextInput
								value={apellidos}
								onChangeText={(value) => {
									setApellidos(value);
									setError(null);
									setSuccess(null);
								}}
								placeholder="Ingresa tus apellidos"
								placeholderTextColor={colors.text.secondary}
								editable={!isSaving}
								style={styles.input}
							/>
						</View>

						<View style={styles.field}>
							<Text style={styles.label}>Correo institucional</Text>

							<TextInput
								value={currentUser?.correo ?? ""}
								editable={false}
								style={[styles.input, styles.disabledInput]}
							/>
						</View>

						{catalogError && <Message title="No se pudieron cargar las sedes" message={catalogError} />}

						<SelectLabel
							label="Sede"
							value={selectedCampusName}
							options={otherCampuses.map((campus) => campus.nombre)}
							disabled={disabledCampus}
							onChange={(name) => {
								const campus = otherCampuses.find((item) => item.nombre === name);
								setSedeId(campus ? Number(campus.id) : (currentUser?.sedeId ?? null));
								setError(null);
								setSuccess(null);
							}}
						/>

						{isLoadingCatalogs && <Text style={styles.helperText}>Cargando sedes activas...</Text>}
						{error && <Message title="No se pudo guardar" message={error} />}
						{success && <Message title="Datos actualizados" message={success} />}

						<View style={styles.actions}>
							<ButtonRounded disabled={!hasChanges || isSaving} onPress={handleSaveProfile}>
								{isSaving ? "Guardando..." : "Guardar cambios"}
							</ButtonRounded>
							<ButtonOutline disabled={isSaving} onPress={() => router.push("/publications")}>
								Mis publicaciones
							</ButtonOutline>
							<ButtonOutline disabled={isSaving} onPress={() => router.push("/requests")}>
								Mis solicitudes
							</ButtonOutline>
							{Platform.OS !== "web" && (
								<>
									<ButtonOutline disabled={isSaving} onPress={() => void configureNotifications()}>
										Configurar notificaciones
									</ButtonOutline>
									{notificationStatus && <Message title="Permiso de notificaciones" message={notificationStatus} />}
								</>
							)}
							<Pressable
								accessibilityRole="button"
								disabled={isSaving}
								onPress={handleSignOut}
								style={styles.signOutButton}
							>
								<Text style={styles.signOutText}>Cerrar sesión</Text>
							</Pressable>
						</View>
					</View>
				</View>
			</View>

			<Footer />
		</ScrollView>
	);
}

const styles = StyleSheet.create({
	screen: {
		width: "100%",
		flex: 1,
	},

	contentContainer: {
		flexGrow: 1,
	},

	section: {
		width: "100%",
		padding: spacing["2xl"],
		backgroundColor: colors.background.page,
	},

	mobileSection: {
		padding: spacing.lg,
	},

	container: {
		width: "100%",
		maxWidth: 1232,
		alignSelf: "center",
		gap: spacing.lg,
	},

	card: {
		width: "100%",
		padding: spacing.xl,
		flexDirection: "row",
		alignItems: "center",
		gap: spacing.lg,
		backgroundColor: colors.background.surface,
		borderWidth: 1,
		borderColor: colors.border.default,
		borderRadius: radius.xl,
	},

	avatar: {
		width: 64,
		height: 64,
		alignItems: "center",
		justifyContent: "center",
		backgroundColor: colors.background.subtle,
		borderWidth: 1,
		borderColor: colors.border.default,
		borderRadius: radius.full,
	},

	avatarText: {
		fontFamily: typography.family,
		fontSize: typography.size.lg,
		fontWeight: typography.weight.bold,
		color: colors.text.primary,
	},

	info: {
		flex: 1,
		gap: spacing.xs,
	},

	name: {
		fontFamily: typography.family,
		fontSize: typography.size.lg,
		fontWeight: typography.weight.bold,
		color: colors.text.primary,
	},

	email: {
		fontFamily: typography.family,
		fontSize: typography.size.sm,
		color: colors.text.secondary,
	},

	badges: {
		flexDirection: "row",
		flexWrap: "wrap",
		gap: spacing.sm,
		paddingTop: spacing.xs,
	},

	badge: {
		flexDirection: "row",
		alignItems: "center",
		gap: spacing.xs,
		paddingVertical: 4,
		paddingHorizontal: 10,
		backgroundColor: colors.background.subtle,
		borderRadius: radius.full,
	},

	badgeText: {
		fontFamily: typography.family,
		fontSize: typography.size.xs,
		color: colors.text.secondary,
	},

	formCard: {
		width: "100%",
		padding: spacing.xl,
		gap: spacing.lg,
		backgroundColor: colors.background.surface,
		borderWidth: 1,
		borderColor: colors.border.default,
		borderRadius: radius.xl,
	},

	field: {
		width: "100%",
		gap: spacing.xs,
	},

	label: {
		fontFamily: typography.family,
		fontSize: typography.size.sm,
		fontWeight: typography.weight.medium,
		color: colors.text.primary,
	},

	input: {
		width: "100%",
		minHeight: 44,
		paddingHorizontal: spacing.md,
		paddingVertical: spacing.sm,
		fontFamily: typography.family,
		fontSize: typography.size.sm,
		color: colors.text.primary,
		backgroundColor: colors.background.surface,
		borderWidth: 1,
		borderColor: colors.border.default,
		borderRadius: radius.md,
	},

	disabledInput: {
		backgroundColor: colors.background.subtle,
		color: colors.text.secondary,
	},

	helperText: {
		fontFamily: typography.family,
		fontSize: typography.size.xs,
		color: colors.text.secondary,
	},

	actions: {
		width: "100%",
		gap: spacing.sm,
	},

	signOutButton: {
		width: "100%",
		minHeight: 44,
		alignItems: "center",
		justifyContent: "center",
		borderWidth: 1,
		borderColor: colors.border.default,
		borderRadius: radius.md,
		backgroundColor: colors.background.surface,
	},

	signOutText: {
		fontFamily: typography.family,
		fontSize: typography.size.sm,
		fontWeight: typography.weight.medium,
		color: colors.action.primary,
	},
});
