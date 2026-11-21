import { Message } from "@/components/common/Message";
import {
	ProductInformation,
	ProductInformationCard,
	PublicationCategory,
} from "@/components/common/ProductInformationCard";
import { ProductPreviewCard } from "@/components/common/ProductPreviewCard";
import { Api } from "@/lib/api";
import { logger } from "@/lib/logger";
import { ProductSchema, ProductType, PublicationFormSchema } from "@/schemas/product.schema";
import { useAuthStore } from "@/stores/auth.store";
import { responsive, spacing } from "@/theme";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { StyleProp, StyleSheet, useWindowDimensions, View, ViewStyle } from "react-native";

interface Categoria extends PublicationCategory {
	estaActivo: boolean;
}

interface Sede {
	id: number;
	nombre: string;
}

export interface PublishProductSectionProps {
	productId?: string;
	style?: StyleProp<ViewStyle>;
}

const emptyForm: ProductInformation = {
	titulo: "",
	descripcion: "",
	categoriaId: "",
	atributos: [{ nombre: "", valor: "" }],
	imagenes: [""],
	soloMismaCategoria: false,
};

export function PublishProductSection({ productId, style }: PublishProductSectionProps) {
	const router = useRouter();
	const currentUser = useAuthStore((state) => state.currentUser);
	const { width } = useWindowDimensions();
	const isTabletDown = responsive.isTabletDown(width);
	const [form, setForm] = useState<ProductInformation>(emptyForm);
	const [categories, setCategories] = useState<Categoria[]>([]);
	const [campusName, setCampusName] = useState("");
	const [isLoading, setIsLoading] = useState(true);
	const [isSaving, setIsSaving] = useState(false);
	const [isUploadingImages, setIsUploadingImages] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);
	const [isAuthorized, setIsAuthorized] = useState(true);

	useEffect(() => {
		if (!currentUser) return;
		let isActive = true;

		const loadPublicationForm = async () => {
			setIsLoading(true);
			setError(null);
			setIsAuthorized(true);

			try {
				const [loadedCategories, campus] = await Promise.all([
					Api<Categoria[]>("/categorias?activos=true"),
					Api<Sede>(`/sedes/${encodeURIComponent(String(currentUser.sedeId))}`),
				]);

				if (!isActive) return;
				setCategories(loadedCategories);
				setCampusName(campus.nombre);

				if (!productId) return;

				const loadedProduct = ProductSchema.parse(
					await Api<ProductType>(`/productos/${encodeURIComponent(productId)}`),
				);

				if (String(loadedProduct.usuarioId) !== String(currentUser.id)) {
					setIsAuthorized(false);
					setError("No puedes editar una publicación que pertenece a otro usuario.");
					return;
				}

				if (!isActive) return;
				setForm({
					titulo: loadedProduct.titulo,
					descripcion: loadedProduct.descripcion,
					categoriaId: loadedProduct.categoriaId,
					soloMismaCategoria: loadedProduct.soloMismaCategoria,
					atributos:
						loadedProduct.atributos && loadedProduct.atributos.length > 0
							? loadedProduct.atributos.map((attribute) => ({ nombre: attribute.nombre, valor: attribute.valor }))
							: [{ nombre: "", valor: "" }],
					imagenes:
						loadedProduct.imagenes && loadedProduct.imagenes.length > 0
							? [...loadedProduct.imagenes]
									.sort((first, second) => (first.orden ?? 0) - (second.orden ?? 0))
									.map((image) => image.url)
							: [""],
				});
			} catch (loadError) {
				const message = loadError instanceof Error ? loadError.message : "No se pudo cargar el formulario.";
				if (isActive) setError(message);
				logger.error("No se pudo cargar el formulario de publicación", loadError);
			} finally {
				if (isActive) setIsLoading(false);
			}
		};

		void loadPublicationForm();
		return () => {
			isActive = false;
		};
	}, [currentUser, productId]);

	const selectedCategoryName = useMemo(
		() => categories.find((category) => String(category.id) === String(form.categoriaId))?.nombre ?? "Categoría",
		[categories, form.categoriaId],
	);

	const previewImage = useMemo(() => {
		const firstImage = form.imagenes.find((image) => image.trim());
		return firstImage ? { uri: firstImage.trim() } : undefined;
	}, [form.imagenes]);

	const handleSave = async () => {
		if (!currentUser || isSaving || isUploadingImages || !isAuthorized) return;
		setError(null);
		setSuccess(null);

		const sanitizedForm = {
			...form,
			atributos: form.atributos
				.map((attribute) => ({ nombre: attribute.nombre.trim(), valor: attribute.valor.trim() }))
				.filter((attribute) => attribute.nombre && attribute.valor),
			imagenes: form.imagenes.map((image) => image.trim()).filter(Boolean),
		};
		// RN-05: Bloquear publicación electrónica con menos de tres fotos.
		const categoryName = categories.find((item) => String(item.id) === String(sanitizedForm.categoriaId))?.nombre;
		const isElectronics = categoryName?.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase() === "electronica";
		if (isElectronics && sanitizedForm.imagenes.length < 3) {
			const missing = 3 - sanitizedForm.imagenes.length;
			setError(`Para Electrónica faltan ${missing} fotografía${missing === 1 ? "" : "s"}. Agrega tres antes de guardar.`);
			return;
		}
		const validation = PublicationFormSchema.safeParse(sanitizedForm);

		if (!validation.success) {
			setError(validation.error.issues[0]?.message ?? "Revisa los datos de la publicación.");
			return;
		}

		setIsSaving(true);
		try {
			const path = productId ? `/productos/${encodeURIComponent(productId)}` : "/productos";
			const method = productId ? "PUT" : "POST";
			const savedProduct = ProductSchema.parse(
				await Api<ProductType>(path, {
					method,
					body: JSON.stringify(validation.data),
				}),
			);

			logger.info(`${productId ? "Publicación actualizada" : "Publicación creada"}: ${savedProduct.id}`);
			setSuccess(productId ? "La publicación se actualizó correctamente." : "La publicación se creó correctamente.");
			setTimeout(() => router.replace("/publications"), 600);
		} catch (saveError) {
			const message = saveError instanceof Error ? saveError.message : "No se pudo guardar la publicación.";
			setError(message);
			logger.error("Falló la publicación del producto", saveError);
		} finally {
			setIsSaving(false);
		}
	};

	if (isLoading) return <Message title="Cargando publicación" message="Estamos preparando el formulario." />;
	if (!isAuthorized) return <Message title="Edición no autorizada" message={error ?? "No puedes editar esta publicación."} />;

	return (
		<View style={[styles.section, isTabletDown && styles.mobileSection, style]}>
			<View style={[styles.layout, isTabletDown && styles.mobileLayout]}>
				<View style={[styles.leftColumn, isTabletDown && styles.mobileLeftColumn]}>
					<ProductInformationCard
						value={form}
						categories={categories}
						campusName={campusName}
						disabled={isSaving || isUploadingImages}
						onUploadingChange={setIsUploadingImages}
						onChange={setForm}
					/>
					{error && <Message title="No se pudo guardar" message={error} />}
					{success && <Message title="Publicación guardada" message={success} />}
					{isSaving && <Message title="Guardando publicación" message="Estamos actualizando la publicación." />}
					{isUploadingImages && <Message title="Subiendo imagen" message="No cierres el formulario hasta terminar la carga." />}
				</View>
				<View style={[styles.previewColumn, isTabletDown && styles.mobilePreviewColumn]}>
					<ProductPreviewCard
						image={previewImage}
						category={selectedCategoryName}
						title={form.titulo || "Título del producto"}
						description={form.descripcion || "Descripción del producto"}
						primaryBadge="Intercambio"
						secondaryBadge={campusName || "Sede institucional"}
						primaryActionLabel={productId ? "Guardar cambios" : "Publicar producto"}
						showSecondaryAction={false}
						isSaving={isSaving || isUploadingImages}
						onPublishPress={handleSave}
					/>
				</View>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	section: { width: "100%", padding: spacing["2xl"] },
	layout: { width: "100%", maxWidth: 1232, alignSelf: "center", flexDirection: "row", alignItems: "flex-start", gap: spacing["2xl"] },
	leftColumn: { flex: 1, minWidth: 0, gap: spacing["2xl"] },
	previewColumn: { width: 389, maxWidth: "100%" },
	mobileSection: { padding: spacing.lg },
	mobileLayout: { flexDirection: "column", alignItems: "stretch", gap: spacing.lg },
	mobileLeftColumn: { width: "100%", flex: 0, minWidth: 0 },
	mobilePreviewColumn: { width: "100%", minWidth: 0 },
});
