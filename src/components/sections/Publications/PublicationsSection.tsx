import { HeaderSections } from "@/components/common/HeaderSections";
import { Message } from "@/components/common/Message";
import { BadgeBlack } from "@/components/ui/Badge/BadgeBlack";
import { BadgeWhite } from "@/components/ui/Badge/BadgeWhite";
import { ButtonOutline, ButtonRounded } from "@/components/ui/Button";
import { Api } from "@/lib/api";
import { logger } from "@/lib/logger";
import { ApiId, ProductImageType, ProductSchema, ProductType } from "@/schemas/product.schema";
import { useAuthStore } from "@/stores/auth.store";
import { colors, radius, responsive, spacing, typography } from "@/theme";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { StyleProp, StyleSheet, Text, useWindowDimensions, View, ViewStyle } from "react-native";

interface Categoria {
	id: ApiId;
	nombre: string;
}

export interface PublicationsSectionProps {
	style?: StyleProp<ViewStyle>;
}

export function PublicationsSection({ style }: PublicationsSectionProps) {
	const router = useRouter();
	const { width } = useWindowDimensions();
	const isTabletDown = responsive.isTabletDown(width);
	const currentUser = useAuthStore((state) => state.currentUser);
	const [products, setProducts] = useState<ProductType[]>([]);
	const [categories, setCategories] = useState<Categoria[]>([]);
	const [images, setImages] = useState<ProductImageType[]>([]);
	const [isLoading, setIsLoading] = useState(false);
	const [hidingProductId, setHidingProductId] = useState<ApiId | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);

	useEffect(() => {
		if (!currentUser) return;
		let isActive = true;
		const loadOwnedProducts = async () => {
			logger.info(`Cargando publicaciones del usuario: ${currentUser.id}`);
			setIsLoading(true);
			setError(null);
			try {
				const [loadedProducts, loadedCategories, loadedImages] = await Promise.all([
					Api<ProductType[]>(`/productos?usuarioId=${encodeURIComponent(String(currentUser.id))}`),
					Api<Categoria[]>("/categorias"),
					Api<ProductImageType[]>("/productosImagenes"),
				]);
				if (isActive) {
					setProducts(loadedProducts);
					setCategories(loadedCategories);
					setImages(loadedImages);
				}
				logger.info(`Publicaciones del usuario cargadas: ${loadedProducts.length}`);
			} catch (loadError) {
				const message = loadError instanceof Error ? loadError.message : "Unknown error";
				if (isActive) setError(message);
				logger.error("No se pudieron cargar las publicaciones del usuario", loadError);
			} finally {
				if (isActive) setIsLoading(false);
			}
		};
		void loadOwnedProducts();
		return () => {
			isActive = false;
		};
	}, [currentUser]);

	const categoryNames = useMemo(
		() => Object.fromEntries(categories.map((category) => [String(category.id), category.nombre])),
		[categories],
	);
	const firstImageByProduct = useMemo(() => {
		const directory: Record<string, ProductImageType> = {};
		[...images]
			.sort((first, second) => first.orden - second.orden)
			.forEach((image) => {
				const key = String(image.productoId);
				if (!directory[key]) directory[key] = image;
			});
		return directory;
	}, [images]);

	const handleHide = async (product: ProductType) => {
		if (!currentUser || hidingProductId !== null || !product.estaVisible) return;
		setError(null);
		setSuccess(null);
		setHidingProductId(product.id);
		try {
			const encodedId = encodeURIComponent(String(product.id));
			const currentProduct = ProductSchema.parse(await Api<ProductType>(`/productos/${encodedId}`));
			if (String(currentProduct.usuarioId) !== String(currentUser.id)) {
				throw new Error("No puedes ocultar una publicación que pertenece a otro usuario.");
			}
			const updatedProduct = ProductSchema.parse(
				await Api<ProductType>(`/productos/${encodedId}`, {
					method: "PATCH",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ estaVisible: false, actualizadoEn: new Date().toISOString() }),
				}),
			);
			setProducts((current) =>
				current.map((item) => (String(item.id) === String(updatedProduct.id) ? updatedProduct : item)),
			);
			setSuccess(`La publicación "${updatedProduct.titulo}" ahora está oculta.`);
			logger.info(`Publicación de producto ocultada: ${updatedProduct.id}`);
		} catch (hideError) {
			const message = hideError instanceof Error ? hideError.message : "No se pudo ocultar la publicación.";
			setError(message);
			logger.error("No se pudo ocultar la publicación del producto", hideError);
		} finally {
			setHidingProductId(null);
		}
	};

	return (
		<View style={[styles.section, isTabletDown && styles.mobileSection, style]}>
			<View style={styles.container}>
				<HeaderSections
					size="2xl"
					title="Mis publicaciones"
					description="Consulta publicaciones visibles y ocultas pertenecientes a tu cuenta."
				/>
				{!currentUser && (
					<Message
						title="Inicia sesión para continuar"
						message="Solo puedes administrar tus propias publicaciones."
					/>
				)}
				{currentUser && isLoading && (
					<Message title="Cargando publicaciones" message="Estamos consultando tus productos." />
				)}
				{currentUser && error && <Message title="No se pudo completar la acción" message={error} />}
				{success && <Message title="Publicación actualizada" message={success} />}
				{currentUser && !isLoading && !error && products.length === 0 && (
					<Message title="Aún no tienes publicaciones" message="Tus productos aparecerán aquí." />
				)}
				{currentUser && !isLoading && products.length > 0 && (
					<View style={styles.grid}>
						{products.map((product) => {
							const image = firstImageByProduct[String(product.id)];
							return (
								<View key={product.id} style={styles.card}>
									{image ? (
										<Image source={{ uri: image.url }} contentFit="cover" style={styles.image} />
									) : (
										<View style={styles.imagePlaceholder}>
											<Text style={styles.description}>Sin imagen</Text>
										</View>
									)}
									<View style={styles.badges}>
										<BadgeBlack>{product.estado}</BadgeBlack>
										<BadgeWhite>{product.estaVisible ? "Visible" : "Oculto"}</BadgeWhite>
									</View>
									<Text style={styles.category}>
										{categoryNames[String(product.categoriaId)] ?? "General"}
									</Text>
									<Text style={styles.title}>{product.titulo}</Text>
									<Text style={styles.description}>{product.descripcion}</Text>
									<View style={styles.actions}>
										<ButtonOutline
											onPress={() =>
												router.push({
													pathname: "/product/[id]",
													params: { id: String(product.id) },
												})
											}
										>
											Ver
										</ButtonOutline>
										{product.estaVisible && (
											<ButtonRounded
												onPress={() =>
													router.push({
														pathname: "/publish",
														params: { productId: String(product.id) },
													})
												}
											>
												Editar
											</ButtonRounded>
										)}
										{product.estaVisible && (
											<ButtonOutline
												disabled={hidingProductId !== null}
												onPress={() => handleHide(product)}
											>
												{String(hidingProductId) === String(product.id)
													? "Ocultando..."
													: "Ocultar"}
											</ButtonOutline>
										)}
									</View>
								</View>
							);
						})}
					</View>
				)}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	section: { width: "100%", padding: spacing["2xl"], backgroundColor: colors.background.page },
	mobileSection: { padding: spacing.lg },
	container: { width: "100%", maxWidth: 1232, alignSelf: "center", gap: spacing.lg },
	grid: { width: "100%", flexDirection: "row", flexWrap: "wrap", gap: spacing.xl },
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
	image: { width: "100%", height: 180, borderRadius: radius.lg },
	imagePlaceholder: {
		width: "100%",
		height: 180,
		alignItems: "center",
		justifyContent: "center",
		backgroundColor: colors.background.subtle,
		borderRadius: radius.lg,
	},
	badges: { flexDirection: "row", justifyContent: "space-between", gap: spacing.sm },
	category: { fontFamily: typography.family, fontSize: typography.size.xs, color: colors.text.secondary },
	title: {
		fontFamily: typography.family,
		fontSize: typography.size.md,
		fontWeight: typography.weight.bold,
		color: colors.text.primary,
	},
	description: {
		fontFamily: typography.family,
		fontSize: typography.size.sm,
		lineHeight: typography.lineHeight.lg,
		color: colors.text.secondary,
	},
	actions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
});
