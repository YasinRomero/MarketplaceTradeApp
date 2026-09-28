import { Footer } from "@/components/common/Footer";
import { Header } from "@/components/common/Header";
import { HeaderSections } from "@/components/common/HeaderSections";
import { Message } from "@/components/common/Message";
import { AccountCircle, Verified } from "@/components/icons";
import { ButtonOutline, ButtonRounded } from "@/components/ui/Button";
import { SelectLabel } from "@/components/common/SelectLabel";
import { Api } from "@/lib/api";
import { logger } from "@/lib/logger";
import { UserSessionType } from "@/schemas/auth.schema";
import { CampusType } from "@/schemas/campus.scheme";
import { useAuthStore } from "@/stores/auth.store";
import { colors, radius, responsive, spacing, typography } from "@/theme";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";

export default function ProfileScreen() {
	const router = useRouter();
	const { width } = useWindowDimensions();
	const isTabletDown = responsive.isTabletDown(width);

	const currentUser = useAuthStore((state) => state.currentUser);
	const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
	const isHydrated = useAuthStore((state) => state.isHydrated);
	const setSession = useAuthStore((state) => state.setSession);
	const clearSession = useAuthStore((state) => state.clearSession);

	const [campuses, setCampuses] = useState<CampusType[]>([]);
	const [isLoadingCampuses, setIsLoadingCampuses] = useState(true);
	const [campusError, setCampusError] = useState<string | null>(null);
	const [sedeId, setSedeId] = useState<number | null>(currentUser?.sedeId ?? null);
	const [isSaving, setIsSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);

	useEffect(() => {
		if (isHydrated && !isAuthenticated) router.replace("/auth");
	}, [isAuthenticated, isHydrated, router]);

	useEffect(() => {
		let isActive = true;
		const loadCampuses = async () => {
			logger.info("Loading active campuses for profile");
			setIsLoadingCampuses(true);
			setCampusError(null);

			try {
				const loadedCampuses = await Api<CampusType[]>("/sedes");
				if (!isActive) return;
				setCampuses(loadedCampuses.filter((campus) => campus.estaActivo));
				logger.info(`Profile campuses loaded: ${loadedCampuses.length}`);
			} catch (loadError) {
				const message = loadError instanceof Error ? loadError.message : "No se pudieron cargar las sedes.";
				if (isActive) setCampusError(message);
				logger.error("Failed to load profile campuses", loadError);
			} finally {
				if (isActive) setIsLoadingCampuses(false);
			}
		};

		void loadCampuses();
		return () => {
			isActive = false;
		};
	}, []);

	// Sedes activas excluyendo la sede actual del usuario.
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

	const hasCampusChanges = Boolean(sedeId && currentUser && Number(sedeId) !== Number(currentUser.sedeId));

	const handleSaveCampus = async () => {
		if (!currentUser || isSaving || !sedeId) return;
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
				body: JSON.stringify({ sedeId: Number(sedeId) }),
			});

			// Refrescamos la sesión con la sede nueva para que publish use la sede correcta.
			setSession(updatedUser, useAuthStore.getState().token ?? "");

			logger.info(`User campus updated: ${updatedUser.correo} -> ${updatedUser.sedeId}`);
			setSuccess("Tu sede se actualizó correctamente.");
		} catch (saveError) {
			const message = saveError instanceof Error ? saveError.message : "No se pudo actualizar la sede.";
			setError(message);
			logger.error("Failed to update user campus", saveError);
		} finally {
			setIsSaving(false);
		}
	};

	const handleSignOut = () => {
		if (currentUser) logger.info(`User logged out: ${currentUser.correo}`);
		clearSession();
		router.replace("/auth/login");
	};

	if (!isHydrated || !isAuthenticated) return null;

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
								<View style={styles.badge}>
									<Verified size={14} color={colors.action.primary} />
									<Text style={styles.badgeText}>{currentUser?.rol}</Text>
								</View>
								<View style={styles.badge}>
									<AccountCircle size={14} color={colors.text.secondary} />
									<Text style={styles.badgeText}>
										{campuses.find((campus) => Number(campus.id) === Number(currentUser?.sedeId))?.nombre ??
											`Sede #${currentUser?.sedeId}`}
									</Text>
								</View>
							</View>
						</View>
					</View>

					<View style={styles.formCard}>
						<HeaderSections
							size="medium"
							icon={<AccountCircle size={12} color={colors.text.secondary} />}
							title="Editar sede"
							description="Tu nombre y correo son proporcionados por tu cuenta institucional; solo puedes cambiar la sede."
						/>

						{campusError && <Message title="No se pudieron cargar las sedes" message={campusError} />}

						<SelectLabel
							label="Sede"
							value={selectedCampusName}
							options={otherCampuses.map((campus) => campus.nombre)}
							disabled={isLoadingCampuses || Boolean(campusError) || isSaving || otherCampuses.length === 0}
							onChange={(name) => {
								const campus = otherCampuses.find((item) => item.nombre === name);
								setSedeId(campus ? Number(campus.id) : currentUser?.sedeId ?? null);
								setError(null);
							}}
						/>

						{isLoadingCampuses && <Text style={styles.helperText}>Cargando sedes activas...</Text>}

						{error && <Message title="No se pudo guardar" message={error} />}
						{success && <Message title="Datos actualizados" message={success} />}

						<View style={styles.actions}>
							<ButtonRounded disabled={!hasCampusChanges || isSaving} onPress={handleSaveCampus}>
								{isSaving ? "Guardando..." : "Guardar cambios"}
							</ButtonRounded>
							<ButtonOutline disabled={isSaving} onPress={() => router.push("/publications")}>
								Mis publicaciones
							</ButtonOutline>
							<ButtonOutline disabled={isSaving} onPress={() => router.push("/requests")}>
								Mis solicitudes
							</ButtonOutline>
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
