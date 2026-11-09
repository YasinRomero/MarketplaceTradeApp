import { CardTransactionProduct } from "@/components/common/CardTransactionProduct";
import { DescriptionAcademicContextCard } from "@/components/common/DescriptionAcademicContextCard";
import { DetailsProductBreadcrumb } from "@/components/common/DetailsProductBreadcrumb";
import { InfoAuthorProduct } from "@/components/common/InfoAuthorProduct";
import { MediaViewerCard } from "@/components/common/MediaViewerCard";
import { Message } from "@/components/common/Message";
import { TechnicalSpecsCard } from "@/components/common/TechnicalSpecsCard";
import { Api } from "@/lib/api";
import { logger } from "@/lib/logger";
import { ProductSchema, ProductType } from "@/schemas/product.schema";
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

			try {
				const loadedProduct = ProductSchema.parse(
					await Api<ProductType>(`/productos/${encodeURIComponent(productId)}`),
				);

				if (!isActive) return;
				setProduct(loadedProduct);
				setProductImages(
					[...(loadedProduct.imagenes ?? [])]
						.sort((first, second) => (first.orden ?? 0) - (second.orden ?? 0))
						.map((image) => ({ uri: image.url })),
				);
			} catch (loadError) {
				const message = loadError instanceof Error ? loadError.message : "No se pudo cargar el producto.";
				if (isActive) setError(message);
				logger.error(`No se pudo cargar el detalle del producto ${productId}`, loadError);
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
	if (error || !product) {
		return (
			<View style={styles.messageContainer}>
				<Message title="La publicación no está disponible" message={error ?? "Producto no encontrado."} />
			</View>
		);
	}

	const isOwner = Boolean(currentUser && String(currentUser.id) === String(product.usuarioId));
	const resolvedCategoryName = product.categoria?.nombre ?? "General";
	const resolvedSiteName = product.sede?.nombre ?? "Sede institucional";
	const authorName = product.usuario
		? `${product.usuario.nombres} ${product.usuario.apellidos}`.trim()
		: `Usuario #${product.usuarioId}`;

	const handleExchangeRequest = () => {
		if (onPrimaryAction) {
			onPrimaryAction();
			return;
		}

		if (!currentUser) {
			router.push("/auth");
			return;
		}

		if (isOwner) {
			setProposalMessage("Esta publicación es tuya: no puedes proponer un intercambio sobre ella.");
			return;
		}

		router.push({ pathname: "/request/proponer", params: { productId: String(product.id) } });
	};


	// Separate responsive layout: mobile elements follow reading order, while
	// desktop keeps the original two-column composition.
	const transactionCard = (
		<CardTransactionProduct
			primaryBadge="Intercambio"
			secondaryBadge={product.estado}
			title={product.titulo}
			reviews={[{ message: product.descripcion }, { message: `Encuentro en ${resolvedSiteName}` }]}
			securityMessage="Verifica el producto antes de confirmar el intercambio."
			primaryActionLabel={product.estado === "DISPONIBLE" && product.estaVisible ? "Proponer intercambio" : null}
			onPrimaryAction={handleExchangeRequest}
			style={isTabletDown ? styles.mobileTransactionCard : undefined}
		/>
	);
	const mediaCard = <MediaViewerCard images={productImages} videos={[]} onZoomPress={onZoomPress} />;
	const authorCard = (
		<InfoAuthorProduct
			authorName={authorName}
			institution={resolvedSiteName}
			details="Usuario verificado"
			rating="Miembro institucional"
			responseTime="Coordinación pendiente"
			location={resolvedSiteName}
			authorMessage="Los intercambios se coordinan entre miembros de la comunidad."
			style={isTabletDown ? styles.mobileAuthorCard : undefined}
		/>
	);
	const specsCard = (
		<TechnicalSpecsCard
			specs={
				product.atributos && product.atributos.length > 0
					? product.atributos.map((attribute) => ({ label: attribute.nombre, value: attribute.valor }))
					: [{ label: "Características", value: "Sin atributos registrados" }]
			}
		/>
	);
	const descriptionCard = (
		<DescriptionAcademicContextCard
			description={product.descripcion}
			academicContext="Producto publicado para intercambio dentro de la comunidad institucional."
			contextTitle="Coordinación del intercambio"
		/>
	);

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
				{proposalMessage && <Message title="No se puede crear la solicitud" message={proposalMessage} />}
				{isTabletDown ? (
					<View style={styles.mobileStack}>
						{transactionCard}
						{mediaCard}
						{authorCard}
						{specsCard}
						{descriptionCard}
					</View>
				) : (
					<View style={styles.columns}>
						<View style={styles.mainColumn}>
							{mediaCard}
							{specsCard}
							{descriptionCard}
						</View>
						<View style={styles.sideColumn}>
							{transactionCard}
							{authorCard}
						</View>
					</View>
				)}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	section: { width: "100%", paddingTop: spacing.xl, paddingHorizontal: spacing["2xl"], paddingBottom: spacing["2xl"], backgroundColor: colors.background.page },
	mobileSection: { paddingTop: spacing.lg, paddingHorizontal: spacing.md, paddingBottom: spacing.xl },
	content: { width: "100%", maxWidth: 1232, alignSelf: "center", gap: spacing.lg },
	columns: { width: "100%", flexDirection: "row", alignItems: "flex-start", gap: spacing["2xl"] },
	mainColumn: { flex: 1, minWidth: 0, gap: spacing.xl },
	sideColumn: { width: 390, maxWidth: "100%", gap: spacing.xl },
	mobileStack: { width: "100%", maxWidth: "100%", minWidth: 0, flexDirection: "column", alignItems: "stretch", gap: spacing.lg },
	mobileTransactionCard: { width: "100%", maxWidth: "100%", minWidth: 0, minHeight: 0, padding: spacing.lg },
	mobileAuthorCard: { width: "100%", maxWidth: "100%", minWidth: 0, minHeight: 0, padding: spacing.lg },
	message: { padding: spacing["2xl"], textAlign: "center" },
	messageContainer: { padding: spacing["2xl"] },
});
