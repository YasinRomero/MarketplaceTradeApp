import { HeaderSections } from "@/components/common/HeaderSections";
import { InputWithLabel } from "@/components/common/InputWithLabel";
import { Message } from "@/components/common/Message";
import { AccountCircle, Tune } from "@/components/icons";
import { BadgeBlack } from "@/components/ui/Badge/BadgeBlack";
import { BadgeOutline } from "@/components/ui/Badge/BadgeOutline";
import { ButtonOutline } from "@/components/ui/Button";
import { InputSelect } from "@/components/ui/InputSelect";
import { Api } from "@/lib/api";
import { logger } from "@/lib/logger";
import { UserType } from "@/schemas/auth.schema";
import { useAuthStore } from "@/stores/auth.store";
import { colors, radius, responsive, spacing, typography } from "@/theme";
import { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";

interface AdminCampus {
	id: number;
	nombre: string;
}

const ROLE_LABELS: Record<string, string> = {
	USUARIO: "Usuario",
	ADMINISTRADOR: "Administrador",
};

const STATUS_OPTIONS = ["Todos los estados", "Activos", "Inactivos"] as const;

export function AdminUsersSection() {
	const { width } = useWindowDimensions();
	const isTabletDown = responsive.isTabletDown(width);

	const currentUserId = useAuthStore((state) => state.currentUser?.id);

	const [users, setUsers] = useState<UserType[]>([]);
	const [campuses, setCampuses] = useState<AdminCampus[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);
	const [search, setSearch] = useState("");
	const [statusFilter, setStatusFilter] = useState<string>(STATUS_OPTIONS[0]);
	const [workingId, setWorkingId] = useState<number | null>(null);

	// F-23: consultar los usuarios registrados.
	useEffect(() => {
		let isActive = true;
		const loadUsers = async () => {
			setIsLoading(true);
			setError(null);

			try {
				logger.info("Cargando usuarios registrados para administración");
				const [loadedUsers, loadedCampuses] = await Promise.all([
					Api<UserType[]>("/usuarios"),
					Api<AdminCampus[]>("/sedes"),
				]);
				if (!isActive) return;
				setUsers(loadedUsers);
				setCampuses(loadedCampuses);
				logger.info(`Usuarios registrados cargados: ${loadedUsers.length}`);
			} catch (loadError) {
				const message = loadError instanceof Error ? loadError.message : "No se pudieron cargar los usuarios.";
				if (isActive) setError(message);
				logger.error("No se pudieron cargar los usuarios de administración", loadError);
			} finally {
				if (isActive) setIsLoading(false);
			}
		};
		void loadUsers();
		return () => {
			isActive = false;
		};
	}, []);

	// F-23: herramientas de búsqueda y filtrado para facilitar la consulta.
	const filteredUsers = useMemo(() => {
		const searchValue = search.trim().toLowerCase();

		return users.filter((user) => {
			const matchesSearch =
				!searchValue ||
				`${user.nombres} ${user.apellidos}`.toLowerCase().includes(searchValue) ||
				user.correo.toLowerCase().includes(searchValue);

			const matchesStatus =
				statusFilter === STATUS_OPTIONS[0] ||
				(statusFilter === "Activos" && user.estaActivo) ||
				(statusFilter === "Inactivos" && !user.estaActivo);

			return matchesSearch && matchesStatus;
		});
	}, [users, search, statusFilter]);

	// F-24: actualizar el estado del usuario sin eliminar su información.
	const handleToggleStatus = async (user: UserType) => {
		if (workingId !== null) return;
		setError(null);
		setSuccess(null);
		setWorkingId(user.id);

		try {
			const encodedUserId = encodeURIComponent(String(user.id));
			const updatedUser = await Api<UserType>(`/usuarios/${encodedUserId}`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ estaActivo: !user.estaActivo }),
			});

			setUsers((current) => current.map((item) => (item.id === updatedUser.id ? updatedUser : item)));
			logger.info(`Estado del usuario actualizado: ${updatedUser.id} -> ${updatedUser.estaActivo}`);
			setSuccess(`El usuario ${updatedUser.correo} quedó ${updatedUser.estaActivo ? "activo" : "inactivo"}.`);
		} catch (statusError) {
			const message = statusError instanceof Error ? statusError.message : "No se pudo actualizar el estado.";
			setError(message);
			logger.error("No se pudo actualizar el estado del usuario", statusError);
		} finally {
			setWorkingId(null);
		}
	};

	return (
		<View style={[styles.section, isTabletDown && styles.mobileSection]}>
			<View style={styles.container}>
				<HeaderSections
					size="2xl"
					title="Usuarios"
					description="Consulta los usuarios registrados y actualiza su estado cuando corresponda."
				/>

				{isLoading && (
					<Message title="Cargando usuarios" message="Estamos consultando las cuentas registradas." />
				)}
				{error && !isLoading && <Message title="No se pudo completar la acción" message={error} />}
				{success && !isLoading && <Message title="Usuarios actualizados" message={success} />}

				{!isLoading && !error && (
					<>
						<View style={styles.filtersCard}>
							<HeaderSections
								size="medium"
								icon={<Tune size={12} color={colors.text.secondary} />}
								title="Buscar y filtrar"
								description="Encuentra usuarios por nombre o correo institucional."
							/>

							<InputWithLabel
								label="Buscar"
								value={search}
								onChangeText={setSearch}
								placeholder="Nombre o correo institucional"
								autoCapitalize="none"
							/>

							<InputSelect
								value={statusFilter}
								options={STATUS_OPTIONS}
								onChange={setStatusFilter}
								containerStyle={styles.statusSelect}
							/>
						</View>

						{filteredUsers.length === 0 && (
							<Message title="Sin resultados" message="No encontramos usuarios con esos criterios." />
						)}

						<View style={styles.list}>
							{filteredUsers.map((user) => (
								<View key={user.id} style={styles.card}>
									<View style={styles.cardHeader}>
										<View style={styles.avatar}>
											<AccountCircle size={22} color={colors.text.secondary} />
										</View>

										<View style={styles.cardInfo}>
											<Text style={styles.cardTitle}>{`${user.nombres} ${user.apellidos}`}</Text>
											<Text style={styles.cardDetail}>{user.correo}</Text>
										</View>

										<View style={styles.cardBadges}>
											<View style={styles.badge}>
												<Text style={styles.badgeText}>
													{ROLE_LABELS[user.rol] ?? user.rol}
												</Text>
											</View>
											{user.estaActivo ? (
												<BadgeBlack>Activa</BadgeBlack>
											) : (
												<BadgeOutline>Oculta</BadgeOutline>
											)}
										</View>
									</View>

									<Text style={styles.cardDetail}>
										{`Sede: ${campuses.find((campus) => campus.id === user.sedeId)?.nombre ?? `Sede #${user.sedeId}`}`}
									</Text>

									{Number(user.id) === Number(currentUserId) ? (
										<Text style={styles.selfNote}>
											Esta es tu cuenta; no puedes cambiar tu propio estado.
										</Text>
									) : (
										<View style={styles.cardActions}>
											<ButtonOutline
												disabled={workingId !== null}
												onPress={() => handleToggleStatus(user)}
											>
												{workingId === user.id
													? "Procesando..."
													: user.estaActivo
														? "Desactivar"
														: "Activar"}
											</ButtonOutline>
										</View>
									)}
								</View>
							))}
						</View>
					</>
				)}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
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
	filtersCard: {
		width: "100%",
		padding: spacing.xl,
		gap: spacing.lg,
		backgroundColor: colors.background.surface,
		borderWidth: 1,
		borderColor: colors.border.default,
		borderRadius: radius.xl,
	},
	statusSelect: {
		width: "100%",
		height: 46,
	},
	list: {
		width: "100%",
		flexDirection: "row",
		flexWrap: "wrap",
		gap: spacing.lg,
	},
	card: {
		flexGrow: 1,
		flexBasis: 320,
		maxWidth: 380,
		padding: spacing.xl,
		gap: spacing.md,
		backgroundColor: colors.background.surface,
		borderWidth: 1,
		borderColor: colors.border.default,
		borderRadius: radius.xl,
	},
	cardHeader: {
		width: "100%",
		flexDirection: "row",
		alignItems: "center",
		gap: spacing.md,
	},
	cardInfo: {
		flex: 1,
		minWidth: 0,
		gap: 2,
	},
	cardBadges: {
		flexDirection: "row",
		flexWrap: "wrap",
		justifyContent: "flex-end",
		gap: spacing.xs,
	},
	avatar: {
		width: 40,
		height: 40,
		alignItems: "center",
		justifyContent: "center",
		backgroundColor: colors.background.subtle,
		borderRadius: radius.full,
	},
	cardTitle: {
		fontFamily: typography.family,
		fontSize: typography.size.sm,
		fontWeight: typography.weight.bold,
		color: colors.text.primary,
	},
	badge: {
		paddingVertical: 4,
		paddingHorizontal: 10,
		backgroundColor: colors.background.subtle,
		borderRadius: radius.full,
	},
	badgeText: {
		fontFamily: typography.family,
		fontSize: typography.size.xs,
		fontWeight: typography.weight.semibold,
	},
	cardDetail: {
		fontFamily: typography.family,
		fontSize: typography.size.sm,
		lineHeight: typography.lineHeight.lg,
		color: colors.text.secondary,
	},
	selfNote: {
		fontFamily: typography.family,
		fontSize: typography.size.xs,
		color: colors.text.muted,
	},
	cardActions: {
		width: "100%",
		flexDirection: "row",
		flexWrap: "wrap",
		gap: spacing.sm,
	},
});
