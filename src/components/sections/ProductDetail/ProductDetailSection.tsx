import { CardTransactionProduct } from "@/components/common/CardTransactionProduct";
import { DescriptionAcademicContextCard } from "@/components/common/DescriptionAcademicContextCard";
import { DetailsProductBreadcrumb } from "@/components/common/DetailsProductBreadcrumb";
import { InfoAuthorProduct } from "@/components/common/InfoAuthorProduct";
import { MediaViewerCard } from "@/components/common/MediaViewerCard";
import { Message } from "@/components/common/Message";
import { TechnicalSpecsCard } from "@/components/common/TechnicalSpecsCard";
import { Api } from "@/lib/api";
import { logger } from "@/lib/logger";
import { UserSessionType } from "@/schemas/auth.schema";
import { CampusType } from "@/schemas/campus.scheme";
import { ProductAttributeType, ProductImageType, ProductType } from "@/schemas/product.schema";
import { useAuthStore } from "@/stores/auth.store";
import { useFilterStore } from "@/stores/filter.store";
import { colors, responsive, spacing } from "@/theme";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ImageSourcePropType, StyleProp, StyleSheet, Text, useWindowDimensions, View, ViewStyle } from "react-native";

export interface ProductDetailSectionProps {
	productId?: string;
	images?: ImageSourcePropType[];
	onPrimaryAction?: () => void;
	onSecondaryAction?: () => void;
	onZoomPress?: (image: ImageSourcePropType, index: number) => void;
	style?: StyleProp<ViewStyle>;
}

// Fallback de nombres por si el catálogo aún no cargó; los reales vienen de /categorias y /sedes.
const categoryNames: Record<string, string> = { 1: "Tecnología", 2: "Libros" };
const siteNames: Record<string, string> = { 1: "Lima Centro", 2: "Lima Norte" };

export function ProductDetailSection({
	productId,
	images = [],
	onPrimaryAction,
	onZoomPress,
	style,
}: ProductDetailSectionProps) {
	const router = useRouter();
	const setFilters = useFilterStore((state) => state.setFilters);
	const { width } = useWindowDimensions();
	const isTabletDown = responsive.isTabletDown(width);

	const currentUser = useAuthStore((state) => state.currentUser);
	const [product, setProduct] = useState<ProductType | null>(null);
	const [productImages, setProductImages] = useState<ImageSourcePropType[]>(images);
	const [attributes, setAttributes] = useState<ProductAttributeType[]>([]);
	const [author, setAuthor] = useState<UserSessionType | null>(null);
	const [campus, setCampus] = useState<CampusType | null>(null);
	const [categoryName, setCategoryName] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [proposalMessage, setProposalMessage] = useState<string | null>(null);

	useEffect(() => {
		let isActive = true;
		const loadProduct = async () => {
			if (!productId?.trim()) {
				setError("Identificador de producto inválido.");
				setIsLoading(false);
				return;
			}

			logger.info(`Cargando detalle del producto: ${productId}`);
			try {
				const encodedProductId = encodeURIComponent(productId);
				const [loadedProduct, loadedImages, loadedAttributes] = await Promise.all([
					Api<ProductType>(`/productos/${encodedProductId}`),
					Api<ProductImageType[]>(`/productosImagenes?productoId=${encodedProductId}`),
					Api<ProductAttributeType[]>(`/productosAtributos?productoId=${encodedProductId}`),
				]);

				// Referencias resueltas en vivo (usuarios, sedes, categorías) para reflejar los datos de db.json.
				const [loadedAuthor, loadedCampus, loadedCategory] = await Promise.all([
					Api<UserSessionType>(`/usuarios/${encodeURIComponent(String(loadedProduct.usuarioId))}`).catch(
						() => null,
					),
					Api<CampusType>(`/sedes/${encodeURIComponent(String(loadedProduct.sedeId))}`).catch(() => null),
					Api<{ nombre: string }>(
						`/categorias/${encodeURIComponent(String(loadedProduct.categoriaId))}`,
					).catch(() => null),
				]);

				if (isActive) {
					setProduct(loadedProduct);
					setProductImages(
						loadedImages
							.sort(
								(first: ProductImageType, second: ProductImageType) =>
									(first.orden ?? 0) - (second.orden ?? 0),
							)
							.map((image: ProductImageType) => ({ uri: image.url })),
					);
					setAttributes(loadedAttributes);
					setAuthor(loadedAuthor);
					setCampus(loadedCampus);
					setCategoryName(loadedCategory?.nombre ?? null);
				}
				logger.info(`Detalle del producto cargado: ${productId}`);
			} catch (loadError) {
				const message = loadError instanceof Error ? loadError.message : "Unknown error";
				if (isActive) setError(message);
				logger.error(`No se pudo cargar el detalle del producto ${productId}`, loadError);
			} finally {
				if (isActive) setIsLoading(false);
			}
		};

		loadProduct();

		return () => {
			isActive = false;
		};
	}, [productId]);

	if (isLoading) return <Text style={styles.message}>Cargando publicación...</Text>;
	if (error || !product)
		return (
			<View style={styles.messageContainer}>
				<Message title="La publicación no está disponible" message={error ?? "Producto no encontrado."} />
			</View>
		);
	const isOwner = currentUser && String(currentUser.id) === String(product.usuarioId);

	// Nombres resueltos en vivo con fallback a los hardcodes del mock.
	const resolvedCategoryName = categoryName ?? categoryNames[String(product.categoriaId)] ?? "General";
	const resolvedSiteName = campus?.nombre ?? siteNames[String(product.sedeId)] ?? "Sede institucional";
	const authorName = author ? `${author.nombres} ${author.apellidos}`.trim() : `Usuario #${product.usuarioId}`;

	const handleExchangeRequest = () => {
		if (onPrimaryAction) {
			onPrimaryAction();
			return;
		}

		if (!currentUser) {
			router.push("/auth");
			return;
		}

		// F-10: el propietario no puede proponer intercambio sobre su propia publicación.
		if (isOwner) {
			setProposalMessage("Esta publicación es tuya: no puedes proponer un intercambio sobre ella.");
			return;
		}

		// F-10: derivar al formulario de propuesta llevando el producto solicitado.
		router.push({ pathname: "/request/proponer", params: { productId: String(product.id) } });
	};

	return (
		<View style={[styles.section, isTabletDown && styles.mobileSection, style]}>
			<View style={styles.content}>
				<DetailsProductBreadcrumb
					items={[
						{ label: "Inicio", onPress: () => router.push("/") },
						{ label: "Marketplace", onPress: () => router.push("/marketplace") },
						{
							label: resolvedCategoryName,
							onPress: () => {
								setFilters({ selectedCategoryId: Number(product.categoriaId) });
								router.push("/marketplace");
							},
						},
						{ label: product.titulo },
					]}
				/>
				{!product.estaVisible && (
					<Message
						title={isOwner ? "Publicación oculta" : "Publicación no disponible"}
						message={
							isOwner
								? "Esta publicación permanece disponible en tu historial, pero no aparece en Marketplace."
								: "Este producto no está disponible para nuevas solicitudes."
						}
					/>
				)}
				{proposalMessage && <Message title="Solicitud pendiente de implementación" message={proposalMessage} />}
				<View style={[styles.columns, isTabletDown && styles.mobileColumns]}>
					<View style={styles.mainColumn}>
						<MediaViewerCard images={productImages} videos={[]} onZoomPress={onZoomPress} />
						<TechnicalSpecsCard
							specs={
								attributes.length > 0
									? attributes.map((attribute) => ({
											label: attribute.nombre,
											value: attribute.valor,
										}))
									: [{ label: "Características", value: "Sin atributos registrados" }]
							}
						/>
						<DescriptionAcademicContextCard
							description={product.descripcion}
							academicContext="Producto publicado para intercambio dentro de la comunidad institucional."
							contextTitle="Coordinación del intercambio"
						/>
					</View>
					<View style={[styles.sideColumn, isTabletDown && styles.mobileSideColumn]}>
						<CardTransactionProduct
							primaryBadge="Intercambio"
							secondaryBadge={product.estado}
							title={product.titulo}
							reviews={[
								{ message: product.descripcion },
								{
									message: `Encuentro en ${resolvedSiteName}`,
								},
							]}
							securityMessage="Verifica el producto antes de confirmar el intercambio."
							primaryActionLabel={
								product.estado === "DISPONIBLE" && product.estaVisible ? "Proponer intercambio" : null
							}
							onPrimaryAction={handleExchangeRequest}
						/>
						<InfoAuthorProduct
							authorName={authorName}
							institution={resolvedSiteName}
							details="Usuario verificado"
							rating="Miembro institucional"
							responseTime="Coordinación pendiente"
							location={resolvedSiteName}
							authorMessage="Los intercambios se coordinan entre miembros de la comunidad."
						/>
					</View>
				</View>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	section: {
		width: "100%",
		paddingTop: spacing.xl,
		paddingHorizontal: spacing["2xl"],
		paddingBottom: spacing["2xl"],
		backgroundColor: colors.background.page,
	},

	mobileSection: {
		paddingTop: spacing.lg,
		paddingHorizontal: spacing.lg,
	},

	content: {
		width: "100%",
		maxWidth: 1232,
		alignSelf: "center",
		gap: spacing.lg,
	},

	columns: {
		width: "100%",
		flexDirection: "row",
		alignItems: "flex-start",
		gap: spacing["2xl"],
	},

	mobileColumns: {
		flexDirection: "column",
	},

	mainColumn: {
		flex: 1,
		minWidth: 0,
		gap: spacing.xl,
	},

	sideColumn: {
		width: 390,
		maxWidth: "100%",
		gap: spacing.xl,
	},

	mobileSideColumn: {
		width: "100%",
	},

	message: {
		padding: spacing["2xl"],
		textAlign: "center",
	},

	messageContainer: {
		padding: spacing["2xl"],
	},
});
