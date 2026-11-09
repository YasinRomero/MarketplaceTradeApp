import { CardProduct } from "@/components/common/CardProduct";
import { Message } from "@/components/common/Message";
import { MarketplaceProduct } from "@/hooks/useMarketplace";
import { useCatalogStore } from "@/stores/catalog.store";
import { colors, responsive, spacing } from "@/theme";
import { useRouter } from "expo-router";
import { useMemo } from "react";
import { StyleProp, StyleSheet, useWindowDimensions, View, ViewStyle } from "react-native";

interface MarketplaceProductsSectionProps {
	products: MarketplaceProduct[];
	isLoading: boolean;
	error: string | null;
	style?: StyleProp<ViewStyle>;
}

export function MarketplaceProductsSection({ products, isLoading, error, style }: MarketplaceProductsSectionProps) {
	const router = useRouter();
	const { width } = useWindowDimensions();
	const isMobileDown = responsive.isMobileDown(width);

	const categories = useCatalogStore((state) => state.categories);
	const campuses = useCatalogStore((state) => state.campuses);

	const categoryNames = useMemo(
		() => Object.fromEntries(categories.map((category) => [String(category.id), category.nombre])),
		[categories],
	);

	const campusNames = useMemo(
		() => Object.fromEntries(campuses.map((campus) => [String(campus.id), campus.nombre])),
		[campuses],
	);

	const handleDetailsProduct = (product: MarketplaceProduct) => {
		router.push({ pathname: "/product/[id]", params: { id: String(product.id) } });
	};

	return (
		<View style={[styles.section, isMobileDown && styles.mobileSection, style]}>
			<View style={styles.content}>
				{isLoading && <Message title="Cargando publicaciones" message="Consultando productos disponibles." />}
				{error && !isLoading && <Message title="No se pudieron cargar los productos" message={error} />}
				{!isLoading && !error && products.length === 0 && (
					<Message title="No encontramos productos" message="Prueba modificando la sede o la búsqueda." />
				)}
				{!isLoading && !error && products.length > 0 && (
					<View style={[styles.productsGrid, isMobileDown && styles.mobileProductsGrid]}>
						{/* RN-02: Mostrar la etiqueta de demanda ALTA. */}
						{/* RN-05: Mostrar DESTACADO mientras siga vigente. */}
						{products.map((product) => (
							<CardProduct
								key={product.id}
								image={{ uri: product.image?.[0]?.url }}
								badge={campusNames[String(product.sedeId)] ?? "Sede institucional"}
								span={[categoryNames[String(product.categoriaId)] ?? "General", product.nivelDemanda === "ALTA" ? "Alta demanda" : null, product.destacadoHasta && new Date(product.destacadoHasta) > new Date() ? "Destacado" : null].filter(Boolean).join(" · ")}
								title={product.titulo}
								description={product.descripcion}
								onActionPress={() => handleDetailsProduct(product)}
								style={styles.productCard}
							/>
						))}
					</View>
				)}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	section: {
		width: "100%",
		paddingHorizontal: spacing["2xl"],
		paddingBottom: spacing["2xl"],
		backgroundColor: colors.background.page,
	},
	mobileSection: {
		paddingHorizontal: spacing.md,
	},
	content: {
		width: "100%",
		maxWidth: 1232,
		alignSelf: "center",
		gap: spacing.xl,
	},
	productsGrid: {
		width: "100%",
		flexDirection: "row",
		flexWrap: "wrap",
		gap: spacing.lg,
	},
	mobileProductsGrid: {
		flexDirection: "column",
		flexWrap: "nowrap",
	},
	productCard: {
		flexBasis: 280,
		flexGrow: 1,
		maxWidth: 380,
	},
});
