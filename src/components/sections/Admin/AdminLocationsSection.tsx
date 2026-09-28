import { HeaderSections } from "@/components/common/HeaderSections";
import { InputWithLabel } from "@/components/common/InputWithLabel";
import { Message } from "@/components/common/Message";
import { Domain } from "@/components/icons";
import { ButtonOutline, ButtonRounded } from "@/components/ui/Button";
import { Api } from "@/lib/api";
import { logger } from "@/lib/logger";
import { CampusFormSchema } from "@/schemas/campus.scheme";
import { colors, radius, responsive, spacing, typography } from "@/theme";
import { useEffect, useState } from "react";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";

interface AdminCampus {
	id: number;
	nombre: string;
	direccion?: string;
	estaActivo: boolean;
	creadoEn: string;
}

type CampusFormState = {
	nombre: string;
	direccion: string;
};

const emptyForm: CampusFormState = { nombre: "", direccion: "" };

export function AdminLocationsSection() {
	const { width } = useWindowDimensions();
	const isTabletDown = responsive.isTabletDown(width);

	const [campuses, setCampuses] = useState<AdminCampus[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [formError, setFormError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);
	const [isSaving, setIsSaving] = useState(false);
	const [form, setForm] = useState<CampusFormState>(emptyForm);
	const [editingId, setEditingId] = useState<number | null>(null);
	const [workingId, setWorkingId] = useState<number | null>(null);
	const [reloadKey, setReloadKey] = useState(0);

	// F-20: consultar las sedes institucionales registradas.
	useEffect(() => {
		let isActive = true;
		const loadCampuses = async () => {
			setIsLoading(true);
			setError(null);

			try {
				logger.info("Loading admin campuses");
				const loadedCampuses = await Api<AdminCampus[]>("/sedes");
				if (!isActive) return;
				setCampuses(loadedCampuses);
				logger.info(`Admin campuses loaded: ${loadedCampuses.length}`);
			} catch (loadError) {
				const message = loadError instanceof Error ? loadError.message : "No se pudieron cargar las sedes.";
				if (isActive) setError(message);
				logger.error("Failed to load admin campuses", loadError);
			} finally {
				if (isActive) setIsLoading(false);
			}
		};

		void loadCampuses();
		return () => {
			isActive = false;
		};
	}, [reloadKey]);

	const resetForm = () => {
		setForm(emptyForm);
		setEditingId(null);
		setFormError(null);
	};

	const startEdit = (campus: AdminCampus) => {
		setEditingId(campus.id);
		setForm({ nombre: campus.nombre, direccion: campus.direccion ?? "" });
		setFormError(null);
		setSuccess(null);
	};

	const handleSave = async () => {
		if (isSaving) return;
		setFormError(null);
		setSuccess(null);

		const validation = CampusFormSchema.safeParse(form);
		if (!validation.success) {
			setFormError(validation.error.issues[0]?.message ?? "Revisa los datos de la sede.");
			return;
		}

		setIsSaving(true);

		try {
			if (editingId === null) {
				// F-19: registrar sede institucional.
				await Api("/sedes", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ ...validation.data, estaActivo: true, creadoEn: new Date().toISOString() }),
				});
				logger.info(`Campus created: ${validation.data.nombre}`);
				setSuccess(`La sede \"${validation.data.nombre}\" se registró correctamente.`);
			} else {
				// F-21: actualizar sede.
				await Api(`/sedes/${encodeURIComponent(String(editingId))}`, {
					method: "PATCH",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ nombre: validation.data.nombre, direccion: validation.data.direccion }),
				});
				logger.info(`Campus updated: ${editingId}`);
				setSuccess(`La sede \"${validation.data.nombre}\" se actualizó correctamente.`);
			}

			resetForm();
			setReloadKey((key) => key + 1);
		} catch (saveError) {
			const message = saveError instanceof Error ? saveError.message : "No se pudo guardar la sede.";
			setFormError(message);
			logger.error("Failed to save campus", saveError);
		} finally {
			setIsSaving(false);
		}
	};

	// F-22: ocultar/mostrar sede sin eliminarla.
	const handleToggleActive = async (campus: AdminCampus) => {
		if (workingId !== null) return;
		setFormError(null);
		setSuccess(null);
		setWorkingId(campus.id);

		try {
			await Api(`/sedes/${encodeURIComponent(String(campus.id))}`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ estaActivo: !campus.estaActivo }),
			});
			logger.info(`Campus visibility updated: ${campus.id} -> ${!campus.estaActivo}`);
			setSuccess(`La sede \"${campus.nombre}\" quedó ${campus.estaActivo ? "oculta" : "visible"}.`);
			setReloadKey((key) => key + 1);
		} catch (toggleError) {
			const message = toggleError instanceof Error ? toggleError.message : "No se pudo actualizar la sede.";
			setFormError(message);
			logger.error("Failed to toggle campus", toggleError);
		} finally {
			setWorkingId(null);
		}
	};

	return (
		<View style={[styles.section, isTabletDown && styles.mobileSection]}>
			<View style={styles.container}>
				<HeaderSections
					size="2xl"
					title="Sedes institucionales"
					description="Administra las sedes que asocian usuarios y organizan las publicaciones."
				/>

				{isLoading && <Message title="Cargando sedes" message="Estamos consultando las sedes." />}
				{error && !isLoading && <Message title="No se pudieron cargar las sedes" message={error} />}

				{!isLoading && !error && (
					<>
						<View style={styles.formCard}>
							<HeaderSections
								size="medium"
								icon={<Domain size={12} color={colors.text.secondary} />}
								title={editingId === null ? "Registrar sede" : `Actualizar sede #${editingId}`}
								description="Las sedes activas están disponibles en el registro y el perfil."
							/>

							<InputWithLabel
								label="Nombre"
								value={form.nombre}
								onChangeText={(nombre) => setForm((current) => ({ ...current, nombre }))}
								placeholder="Ej. Lima Centro"
								editable={!isSaving}
							/>

							<InputWithLabel
								label="Dirección"
								value={form.direccion}
								onChangeText={(direccion) => setForm((current) => ({ ...current, direccion }))}
								placeholder="Ej. Lima, Perú"
								editable={!isSaving}
							/>

							{formError && <Message title="No se pudo guardar" message={formError} />}
							{success && <Message title="Sedes actualizadas" message={success} />}

							<View style={styles.formActions}>
								<ButtonRounded disabled={isSaving} onPress={handleSave}>
									{isSaving ? "Guardando..." : editingId === null ? "Registrar sede" : "Guardar cambios"}
								</ButtonRounded>
								{editingId !== null && (
									<ButtonOutline disabled={isSaving} onPress={resetForm}>
										Cancelar edición
									</ButtonOutline>
								)}
							</View>
						</View>

						{campuses.length === 0 && (
							<Message title="Sin sedes" message="Registra la primera sede institucional de la plataforma." />
						)}

						<View style={styles.list}>
							{campuses.map((campus) => (
								<View key={campus.id} style={styles.card}>
									<View style={styles.cardHeader}>
										<Text style={styles.cardTitle}>{campus.nombre}</Text>
										<View
											style={[
												styles.badge,
												{ backgroundColor: campus.estaActivo ? colors.card.green.background : colors.background.subtle },
											]}
										>
											<Text
												style={[
													styles.badgeText,
													{ color: campus.estaActivo ? colors.card.green.foreground : colors.text.secondary },
												]}
											>
												{campus.estaActivo ? "Activa" : "Oculta"}
											</Text>
										</View>
									</View>

									{campus.direccion && <Text style={styles.cardDetail}>{campus.direccion}</Text>}

									<View style={styles.cardActions}>
										<ButtonOutline disabled={workingId !== null || isSaving} onPress={() => startEdit(campus)}>
											Actualizar
										</ButtonOutline>
										<ButtonOutline
											disabled={workingId !== null || isSaving}
											onPress={() => handleToggleActive(campus)}
										>
											{workingId === campus.id ? "Procesando..." : campus.estaActivo ? "Ocultar" : "Mostrar"}
										</ButtonOutline>
									</View>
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
	formCard: {
		width: "100%",
		padding: spacing.xl,
		gap: spacing.lg,
		backgroundColor: colors.background.surface,
		borderWidth: 1,
		borderColor: colors.border.default,
		borderRadius: radius.xl,
	},
	formActions: {
		width: "100%",
		gap: spacing.sm,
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
		justifyContent: "space-between",
		gap: spacing.sm,
	},
	cardTitle: {
		flex: 1,
		fontFamily: typography.family,
		fontSize: typography.size.md,
		fontWeight: typography.weight.bold,
		color: colors.text.primary,
	},
	badge: {
		paddingVertical: 4,
		paddingHorizontal: 10,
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
	cardActions: {
		width: "100%",
		flexDirection: "row",
		flexWrap: "wrap",
		gap: spacing.sm,
	},
});
