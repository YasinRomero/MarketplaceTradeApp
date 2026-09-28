import { Message } from "@/components/common/Message";
import {
	ProductInformation,
	ProductInformationCard,
	PublicationCategory,
} from "@/components/common/ProductInformationCard";
import { ProductPreviewCard } from "@/components/common/ProductPreviewCard";
import { Api } from "@/lib/api";
import { logger } from "@/lib/logger";
import {
	ApiId,
	ProductAttributeType,
	ProductImageType,
	ProductSchema,
	ProductType,
	PublicationFormSchema,
} from "@/schemas/product.schema";
import { useAuthStore } from "@/stores/auth.store";
import { responsive, spacing } from "@/theme";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { StyleProp, StyleSheet, useWindowDimensions, View, ViewStyle } from "react-native";

interface Categoria extends PublicationCategory {
	estaActivo: boolean;
}

interface Sede {
	id: ApiId;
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
};

const normalizeForeignId = (id: ApiId): ApiId => {
	const value = String(id);
	return /^\d+$/.test(value) ? Number(value) : id;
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
				const categoryRequest = Api<Categoria[]>("/categorias");
				const campusRequest = Api<Sede>(`/sedes/${encodeURIComponent(String(currentUser.sedeId))}`);
				const [loadedCategories, campus] = await Promise.all([categoryRequest, campusRequest]);
				if (!isActive) return;
				setCategories(loadedCategories.filter((category) => category.estaActivo));
				setCampusName(campus.nombre);

				if (!productId) return;
				logger.info(`Cargando publicación para editar: ${productId}`);
				const encodedProductId = encodeURIComponent(productId);
				const [loadedProduct, loadedAttributes, loadedImages] = await Promise.all([
					Api<ProductType>(`/productos/${encodedProductId}`),
					Api<ProductAttributeType[]>(`/productosAtributos?productoId=${encodedProductId}`),
					Api<ProductImageType[]>(`/productosImagenes?productoId=${encodedProductId}`),
				]);
				const product = ProductSchema.parse(loadedProduct);
				if (String(product.usuarioId) !== String(currentUser.id)) {
					setIsAuthorized(false);
					setError("No puedes editar una publicación que pertenece a otro usuario.");
					logger.warn(`Edición de producto rechazada porque el propietario no coincide: ${productId}`);
					return;
				}
				if (!isActive) return;
				setForm({
					titulo: product.titulo,
					descripcion: product.descripcion,
					categoriaId: product.categoriaId,
					atributos:
						loadedAttributes.length > 0
							? loadedAttributes.map((attribute) => ({
									nombre: attribute.nombre,
									valor: attribute.valor,
								}))
							: [{ nombre: "", valor: "" }],
					imagenes:
						loadedImages.length > 0
							? [...loadedImages]
									.sort((first, second) => first.orden - second.orden)
									.map((image) => image.url)
							: [""],
				});
				logger.info(`Publicación cargada para editar: ${productId}`);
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

	const replaceRelatedData = async (
		savedProductId: ApiId,
		attributes: { nombre: string; valor: string }[],
		images: string[],
	) => {
		if (productId) {
			const encodedProductId = encodeURIComponent(String(savedProductId));
			const [currentAttributes, currentImages] = await Promise.all([
				Api<ProductAttributeType[]>(`/productosAtributos?productoId=${encodedProductId}`),
				Api<ProductImageType[]>(`/productosImagenes?productoId=${encodedProductId}`),
			]);
			await Promise.all([
				...currentAttributes.map((attribute: ProductAttributeType) =>
					Api(`/productosAtributos/${encodeURIComponent(String(attribute.id))}`, { method: "DELETE" }),
				),
				...currentImages.map((image: ProductImageType) =>
					Api(`/productosImagenes/${encodeURIComponent(String(image.id))}`, { method: "DELETE" }),
				),
			]);
		}

		const createdAt = new Date().toISOString();
		await Promise.all(
			attributes.map((attribute: { nombre: string; valor: string }) =>
				Api("/productosAtributos", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ productoId: savedProductId, ...attribute, creadoEn: createdAt }),
				}),
			),
		);
		logger.info(`Atributos del producto creados: ${attributes.length}`);

		await Promise.all(
			images.map((url: string, index: number) =>
				Api("/productosImagenes", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ productoId: savedProductId, url, orden: index + 1, creadoEn: createdAt }),
				}),
			),
		);
		logger.info(`Imágenes del producto creadas: ${images.length}`);
	};

	const handleSave = async () => {
		if (!currentUser || isSaving || !isAuthorized) return;
		setError(null);
		setSuccess(null);
		const sanitizedForm = {
			...form,
			atributos: form.atributos
				.map((attribute) => ({ nombre: attribute.nombre.trim(), valor: attribute.valor.trim() }))
				.filter((attribute) => attribute.nombre || attribute.valor),
			imagenes: form.imagenes.map((image) => image.trim()).filter(Boolean),
		};
		const validation = PublicationFormSchema.safeParse(sanitizedForm);
		if (!validation.success) {
			setError(validation.error.issues[0]?.message ?? "Revisa los datos de la publicación.");
			return;
		}
		if (!categories.some((category) => String(category.id) === String(validation.data.categoriaId))) {
			setError("Selecciona una categoría activa.");
			return;
		}

		setIsSaving(true);
		try {
			const now = new Date().toISOString();
			let savedProduct: ProductType;
			if (productId) {
				const currentProduct = ProductSchema.parse(
					await Api<ProductType>(`/productos/${encodeURIComponent(productId)}`),
				);
				if (String(currentProduct.usuarioId) !== String(currentUser.id)) {
					throw new Error("No puedes editar una publicación que pertenece a otro usuario.");
				}
				logger.info(`Actualizando publicación: ${productId}`);
				savedProduct = ProductSchema.parse(
					await Api<ProductType>(`/productos/${encodeURIComponent(productId)}`, {
						method: "PATCH",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({
							categoriaId: validation.data.categoriaId,
							titulo: validation.data.titulo,
							descripcion: validation.data.descripcion,
							actualizadoEn: now,
						}),
					}),
				);
			} else {
				logger.info(`Creando publicación: ${validation.data.titulo}`);
				savedProduct = ProductSchema.parse(
					await Api<ProductType>("/productos", {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({
							usuarioId: normalizeForeignId(currentUser.id),
							categoriaId: validation.data.categoriaId,
							sedeId: currentUser.sedeId,
							titulo: validation.data.titulo,
							descripcion: validation.data.descripcion,
							estado: "DISPONIBLE",
							estaVisible: true,
							creadoEn: now,
							actualizadoEn: null,
						}),
					}),
				);
			}

			await replaceRelatedData(savedProduct.id, validation.data.atributos, validation.data.imagenes);
			logger.info(`${productId ? "Publicación actualizada" : "Publicación creada"}: ${savedProduct.id}`);
			setSuccess(
				productId ? "La publicación se actualizó correctamente." : "La publicación se creó correctamente.",
			);
			setTimeout(() => router.replace("/publications"), 600);
		} catch (saveError) {
			const message = saveError instanceof Error ? saveError.message : "No se pudo guardar la publicación.";
			setError(message);
			logger.error("Falló la publicación del producto", saveError);
		} finally {
			setIsSaving(false);
		}
	};

	const handleImageUpload = () => {
		logger.info("Cargando imagen...");
	};

	if (isLoading) return <Message title="Cargando publicación" message="Estamos preparando el formulario." />;
	if (!isAuthorized)
		return <Message title="Edición no autorizada" message={error ?? "No puedes editar esta publicación."} />;

	return (
		<View style={[styles.section, isTabletDown && styles.mobileSection, style]}>
			<View style={[styles.layout, isTabletDown && styles.mobileLayout]}>
				<View style={styles.leftColumn}>
					<ProductInformationCard
						value={form}
						categories={categories}
						campusName={campusName}
						disabled={isSaving}
						onChange={setForm}
						onImagePress={handleImageUpload}
					/>
					{error && <Message title="No se pudo guardar" message={error} />}
					{success && <Message title="Publicación guardada" message={success} />}
					{isSaving && <Message title="Guardando publicación" message="Estamos actualizando JSON Server." />}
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
						isSaving={isSaving}
						onPublishPress={handleSave}
					/>
				</View>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	section: { width: "100%", padding: spacing["2xl"] },
	layout: {
		width: "100%",
		maxWidth: 1232,
		alignSelf: "center",
		flexDirection: "row",
		alignItems: "flex-start",
		gap: spacing["2xl"],
	},
	leftColumn: { flex: 1, minWidth: 0, gap: spacing["2xl"] },
	previewColumn: { width: 389, maxWidth: "100%" },
	mobileSection: { padding: spacing.lg },
	mobileLayout: { flexDirection: "column" },
	mobilePreviewColumn: { width: "100%" },
});
