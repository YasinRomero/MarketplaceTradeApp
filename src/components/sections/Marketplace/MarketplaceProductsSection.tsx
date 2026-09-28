import { CardProduct } from "@/components/common/CardProduct";
import { Message } from "@/components/common/Message";
import { api } from "@/lib/api";
import { logger } from "@/lib/logger";
import { Producto, ProductoImagen } from "@/schemas/product.schema";
import { colors, responsive, spacing } from "@/theme";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { StyleProp, StyleSheet, useWindowDimensions, View, ViewStyle } from "react-native";

export interface MarketplaceProductsSectionProps {
	style?: StyleProp<ViewStyle>;
	searchValue?: string;
	selectedSede?: string | null;
	sortValue?: string;
	onResultCountChange?: (count: number) => void;
}

const categoryNames: Record<string, string> = { 1: "Tecnología", 2: "Libros" };
const siteNames: Record<string, string> = { 1: "Lima Centro", 2: "Lima Norte" };

export function MarketplaceProductsSection({
	style,
	searchValue = "",
	selectedSede = null,
	sortValue = "Relevancia",
	onResultCountChange,
}: MarketplaceProductsSectionProps) {
	const router = useRouter();
	const { width } = useWindowDimensions();
	const isMobileDown = responsive.isMobileDown(width);
	const [products, setProducts] = useState<Producto[]>([]);
	const [images, setImages] = useState<ProductoImagen[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let isActive = true;

		const loadProducts = async () => {
			logger.info("Loading marketplace products");
			setIsLoading(true);
			setError(null);

			try {
				const [response, loadedImages] = await Promise.all([
					api<Producto[]>("/productos"),
					api<ProductoImagen[]>("/productosImagenes"),
				]);
				const availableProducts = response.filter(
					(product) => product.estaVisible && product.estado === "DISPONIBLE",
				);
				if (isActive) {
					setProducts(availableProducts);
					setImages(loadedImages);
				}
				logger.info(`Marketplace products loaded: ${availableProducts.length}`);
			} catch (loadError) {
				const message = loadError instanceof Error ? loadError.message : "Unknown error";
				if (isActive) setError(message);
				logger.error("Failed to load marketplace products", loadError);
			} finally {
				if (isActive) setIsLoading(false);
			}
		};

		void loadProducts();
		return () => {
			isActive = false;
		};
	}, []);

	const visibleProducts = useMemo(() => {
		const normalizedSearch = searchValue.trim().toLowerCase();
		const result = products.filter((product) => {
			const category = categoryNames[String(product.categoriaId)] ?? "General";
			const site = siteNames[String(product.sedeId)] ?? "Sede institucional";
			const matchesSearch =
				!normalizedSearch ||
				product.titulo.toLowerCase().includes(normalizedSearch) ||
				product.descripcion.toLowerCase().includes(normalizedSearch) ||
				category.toLowerCase().includes(normalizedSearch);

			return matchesSearch && (!selectedSede || site === selectedSede);
		});

		return sortValue === "Más recientes"
			? [...result].sort((first, second) => second.creadoEn.localeCompare(first.creadoEn))
			: result;
	}, [products, searchValue, selectedSede, sortValue]);
	const firstImageByProduct = useMemo(() => {
		const directory: Record<string, ProductoImagen> = {};
		[...images]
			.sort((first, second) => first.orden - second.orden)
			.forEach((image) => {
				const key = String(image.productoId);
				if (!directory[key]) directory[key] = image;
			});
		return directory;
	}, [images]);

	useEffect(() => {
		onResultCountChange?.(visibleProducts.length);
	}, [onResultCountChange, visibleProducts.length]);

	return (
		<View style={[styles.section, isMobileDown && styles.mobileSection, style]}>
			<View style={styles.content}>
				{isLoading && <Message title="Cargando publicaciones" message="Consultando productos disponibles." />}
				{error && !isLoading && <Message title="No se pudieron cargar los productos" message={error} />}
				{!isLoading && !error && visibleProducts.length === 0 && (
					<Message title="No encontramos productos" message="Prueba modificando la sede o la búsqueda." />
				)}
				{!isLoading && !error && visibleProducts.length > 0 && (
					<View style={[styles.productsGrid, isMobileDown && styles.mobileProductsGrid]}>
						{visibleProducts.map((product) => (
							<CardProduct
								key={product.id}
								image={
									firstImageByProduct[String(product.id)]
										? { uri: firstImageByProduct[String(product.id)].url }
										: undefined
								}
								primaryBadge="Intercambio"
								secondaryBadge={siteNames[String(product.sedeId)] ?? "Sede institucional"}
								span={categoryNames[String(product.categoriaId)] ?? "General"}
								title={product.titulo}
								description={product.descripcion}
								price={product.estado}
								onActionPress={() =>
									router.push({ pathname: "/productdetails", params: { id: String(product.id) } })
								}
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
	mobileSection: { paddingHorizontal: spacing.md },
	content: { width: "100%", maxWidth: 1232, alignSelf: "center", gap: spacing.xl },
	productsGrid: { width: "100%", flexDirection: "row", flexWrap: "wrap", gap: spacing.lg },
	mobileProductsGrid: { flexDirection: "column", flexWrap: "nowrap" },
	productCard: { flexBasis: 280, flexGrow: 1, maxWidth: 380 },
});
