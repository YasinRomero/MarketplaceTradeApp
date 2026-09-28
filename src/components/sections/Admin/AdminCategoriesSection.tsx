import { HeaderSections } from "@/components/common/HeaderSections";
import { InputWithLabel } from "@/components/common/InputWithLabel";
import { Message } from "@/components/common/Message";
import { News } from "@/components/icons";
import { BadgeBlack } from "@/components/ui/Badge/BadgeBlack";
import { BadgeOutline } from "@/components/ui/Badge/BadgeOutline";
import { ButtonOutline, ButtonRounded } from "@/components/ui/Button";
import { Api } from "@/lib/api";
import { logger } from "@/lib/logger";
import { CategoryFormSchema, CategoryType } from "@/schemas/category.schema";
import { useCatalogStore } from "@/stores/catalog.store";
import { colors, radius, responsive, spacing, typography } from "@/theme";
import { useEffect, useState } from "react";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";

type CategoryFormState = {
	nombre: string;
	descripcion: string;
};

interface AdminCategoriesSectionProps {
	onUpdated?: () => void;
}

export function AdminCategoriesSection({ onUpdated }: AdminCategoriesSectionProps) {
	const { width } = useWindowDimensions();
	const isTabletDown = responsive.isTabletDown(width);

	const categories = useCatalogStore((state) => state.categories);
	const isLoading = useCatalogStore((state) => state.isLoading);
	const error = useCatalogStore((state) => state.error);
	const loadCatalogs = useCatalogStore((state) => state.loadCatalogs);

	const [formError, setFormError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);
	const [isSaving, setIsSaving] = useState(false);
	const [form, setForm] = useState<CategoryFormState>({
		nombre: "",
		descripcion: "",
	});
	const [editingId, setEditingId] = useState<number | null>(null);
	const [workingId, setWorkingId] = useState<number | null>(null);

	useEffect(() => {
		void loadCatalogs();
	}, [loadCatalogs]);

	const resetForm = () => {
		setForm({ nombre: "", descripcion: "" });
		setEditingId(null);
		setFormError(null);
	};

	const startEdit = (category: CategoryType) => {
		setEditingId(category.id);
		setForm({ nombre: category.nombre, descripcion: category.descripcion ?? "" });
		setFormError(null);
		setSuccess(null);
		if (onUpdated) onUpdated();
	};

	const handleSave = async () => {
		if (isSaving) return;

		setFormError(null);
		setSuccess(null);

		const validation = CategoryFormSchema.safeParse(form);

		if (!validation.success) {
			setFormError(validation.error.issues[0]?.message ?? "Revisa los datos de la categoría.");
			return;
		}

		setIsSaving(true);

		try {
			if (editingId === null) {
				await Api("/categorias", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ ...validation.data, estaActivo: true, creadoEn: new Date().toISOString() }),
				});

				logger.info(`Categoría creada: ${validation.data.nombre}`);
				setSuccess(`La categoría "${validation.data.nombre}" se registró correctamente.`);
			} else {
				await Api(`/categorias/${encodeURIComponent(String(editingId))}`, {
					method: "PATCH",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ nombre: validation.data.nombre, descripcion: validation.data.descripcion }),
				});

				logger.info(`Categoría actualizada: ${editingId}`);
				setSuccess(`La categoría "${validation.data.nombre}" se actualizó correctamente.`);
			}

			resetForm();

			await loadCatalogs();
			if (onUpdated) onUpdated();
		} catch (saveError) {
			const message = saveError instanceof Error ? saveError.message : "No se pudo guardar la categoría.";
			setFormError(message);
			logger.error("No se pudo guardar la categoría", saveError);
		} finally {
			setIsSaving(false);
		}
	};

	const handleToggleActive = async (category: CategoryType) => {
		if (workingId !== null) return;

		setFormError(null);
		setSuccess(null);
		setWorkingId(category.id);

		try {
			await Api(`/categorias/${encodeURIComponent(String(category.id))}`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ estaActivo: !category.estaActivo }),
			});

			logger.info(`Visibilidad de la categoría actualizada: ${category.id} -> ${!category.estaActivo}`);
			setSuccess(`La categoría "${category.nombre}" quedó ${category.estaActivo ? "oculta" : "visible"}.`);

			await loadCatalogs();
			if (onUpdated) onUpdated();
		} catch (toggleError) {
			const message = toggleError instanceof Error ? toggleError.message : "No se pudo actualizar la categoría.";
			setFormError(message);
			logger.error("No se pudo cambiar la visibilidad de la categoría", toggleError);
		} finally {
			setWorkingId(null);
		}
	};

	return (
		<View style={[styles.section, isTabletDown && styles.mobileSection]}>
			<View style={styles.container}>
				<HeaderSections
					size="2xl"
					title="Categorías"
					description="Administra las categorías que clasifican las publicaciones de INTIDO."
				/>

				{isLoading && <Message title="Cargando categorías" message="Estamos consultando el catálogo." />}
				{error && !isLoading && <Message title="No se pudieron cargar las categorías" message={error} />}
				{!isLoading && !error && (
					<>
						<View style={styles.formCard}>
							<HeaderSections
								size="medium"
								icon={<News size={12} color={colors.text.secondary} />}
								title={
									editingId === null ? "Registrar categoría" : `Actualizar categoría #${editingId}`
								}
								description="Las categorías activas están disponibles al publicar productos."
							/>

							<InputWithLabel
								label="Nombre"
								value={form.nombre}
								onChangeText={(nombre) =>
									setForm((current) => ({
										...current,
										nombre,
									}))
								}
								placeholder="Ej. Tecnología"
								editable={!isSaving}
							/>

							<InputWithLabel
								label="Descripción"
								value={form.descripcion}
								onChangeText={(descripcion) => setForm((current) => ({ ...current, descripcion }))}
								placeholder="Describe el propósito de la categoría."
								editable={!isSaving}
							/>

							{formError && <Message title="No se pudo guardar" message={formError} />}
							{success && <Message title="Categorías actualizadas" message={success} />}

							<View style={styles.formActions}>
								<ButtonRounded disabled={isSaving} onPress={handleSave}>
									{isSaving
										? "Guardando..."
										: editingId === null
											? "Registrar categoría"
											: "Guardar cambios"}
								</ButtonRounded>

								{editingId !== null && (
									<ButtonOutline disabled={isSaving} onPress={resetForm}>
										Cancelar edición
									</ButtonOutline>
								)}
							</View>
						</View>

						{categories.length === 0 && (
							<Message
								title="Sin categorías"
								message="Registra la primera categoría para clasificar publicaciones."
							/>
						)}

						<View style={styles.list}>
							{categories.map((category) => (
								<View key={category.id} style={styles.card}>
									<View style={styles.cardHeader}>
										<Text style={styles.cardTitle}>{category.nombre}</Text>
										{category.estaActivo ? (
											<BadgeBlack>Activa</BadgeBlack>
										) : (
											<BadgeOutline>Oculta</BadgeOutline>
										)}
									</View>

									{category.descripcion && (
										<Text style={styles.cardDetail}>{category.descripcion}</Text>
									)}

									<View style={styles.cardActions}>
										<ButtonOutline
											disabled={workingId !== null || isSaving}
											onPress={() => startEdit(category)}
										>
											Actualizar
										</ButtonOutline>

										<ButtonOutline
											disabled={workingId !== null || isSaving}
											onPress={() => handleToggleActive(category)}
										>
											{workingId === category.id
												? "Procesando..."
												: category.estaActivo
													? "Ocultar"
													: "Mostrar"}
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
