import { CardTransactionProduct } from "@/components/common/CardTransactionProduct";
import { DescriptionAcademicContextCard } from "@/components/common/DescriptionAcademicContextCard";
import { DetailsProductBreadcrumb } from "@/components/common/DetailsProductBreadcrumb";
import { InfoAuthorProduct } from "@/components/common/InfoAuthorProduct";
import { MediaViewerCard } from "@/components/common/MediaViewerCard";
import { Message } from "@/components/common/Message";
import { TechnicalSpecsCard } from "@/components/common/TechnicalSpecsCard";
import { api } from "@/lib/api";
import { logger } from "@/lib/logger";
import { Producto, ProductoAtributo, ProductoImagen } from "@/schemas/product.schema";
import { useAuthStore } from "@/stores/auth.store";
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
	const { width } = useWindowDimensions();
	const isTabletDown = responsive.isTabletDown(width);

	const currentUser = useAuthStore((state) => state.currentUser);
	const [product, setProduct] = useState<Producto | null>(null);
	const [productImages, setProductImages] = useState<ImageSourcePropType[]>(images);
	const [attributes, setAttributes] = useState<ProductoAtributo[]>([]);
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

			logger.info(`Loading product detail: ${productId}`);
			try {
				const encodedProductId = encodeURIComponent(productId);
				const [loadedProduct, loadedImages, loadedAttributes] = await Promise.all([
					api<Producto>(`/productos/${encodedProductId}`),
					api<ProductoImagen[]>(`/productosImagenes?productoId=${encodedProductId}`),
					api<ProductoAtributo[]>(`/productosAtributos?productoId=${encodedProductId}`),
				]);
				if (isActive) {
					setProduct(loadedProduct);
					setProductImages(
						loadedImages
							.sort((first, second) => first.orden - second.orden)
							.map((image) => ({ uri: image.url })),
					);
					setAttributes(loadedAttributes);
				}
				logger.info(`Product detail loaded: ${productId}`);
			} catch (loadError) {
				const message = loadError instanceof Error ? loadError.message : "Unknown error";
				if (isActive) setError(message);
				logger.error(`Failed to load product detail ${productId}`, loadError);
			} finally {
				if (isActive) setIsLoading(false);
			}
		};
		void loadProduct();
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

	const handleExchangeRequest = () => {
		if (onPrimaryAction) {
			onPrimaryAction();
			return;
		}
		if (!currentUser) {
			router.push("/auth");
			return;
		}
		setProposalMessage("El envío de solicitudes de intercambio se habilitará en una fase posterior.");
	};

	return (
		<View style={[styles.section, isTabletDown && styles.mobileSection, style]}>
			<View style={styles.content}>
				<DetailsProductBreadcrumb
					items={[
						{ label: "Inicio" },
						{ label: "Marketplace" },
						{ label: categoryNames[String(product.categoriaId)] ?? "General" },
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
							specs={attributes.map((attribute) => ({ label: attribute.nombre, value: attribute.valor }))}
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
									message: `Encuentro en ${siteNames[String(product.sedeId)] ?? "sede institucional"}`,
								},
							]}
							securityMessage="Verifica el producto antes de confirmar el intercambio."
							primaryActionLabel={
								product.estado === "DISPONIBLE" && product.estaVisible ? "Proponer intercambio" : null
							}
							onPrimaryAction={handleExchangeRequest}
						/>
						<InfoAuthorProduct
							authorName={`Usuario #${product.usuarioId}`}
							institution={siteNames[String(product.sedeId)] ?? "Sede institucional"}
							rating="Miembro institucional"
							responseTime="Coordinación pendiente"
							location={siteNames[String(product.sedeId)] ?? "Sede institucional"}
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
	mobileSection: { paddingTop: spacing.lg, paddingHorizontal: spacing.lg },
	content: { width: "100%", maxWidth: 1232, alignSelf: "center", gap: spacing.lg },
	columns: { width: "100%", flexDirection: "row", alignItems: "flex-start", gap: spacing["2xl"] },
	mobileColumns: { flexDirection: "column" },
	mainColumn: { flex: 1, minWidth: 0, gap: spacing.xl },
	sideColumn: { width: 390, maxWidth: "100%", gap: spacing.xl },
	mobileSideColumn: { width: "100%" },
	message: { padding: spacing["2xl"], textAlign: "center" },
	messageContainer: { padding: spacing["2xl"] },
});
