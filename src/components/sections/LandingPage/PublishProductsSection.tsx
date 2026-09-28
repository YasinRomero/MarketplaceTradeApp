import { CardProduct } from "@/components/common/CardProduct";
import { LandingParagraph } from "@/components/common/LandingParagraph";
import { Message } from "@/components/common/Message";
import { ButtonOutline } from "@/components/ui/Button";
import { Api } from "@/lib/api";
import { logger } from "@/lib/logger";
import { ProductImageType, ProductType } from "@/schemas/product.schema";
import { colors, responsive, spacing } from "@/theme";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";

const siteNames: Record<string, string> = { 1: "Lima Centro", 2: "Lima Norte" };
const categoryNames: Record<string, string> = { 1: "Tecnología", 2: "Libros" };

export function PublishProductsSection() {
	const router = useRouter();
	const { width } = useWindowDimensions();
	const isMobile = responsive.isTabletDown(width);
	const [products, setProducts] = useState<ProductType[]>([]);
	const [images, setImages] = useState<ProductImageType[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let isActive = true;
		const loadRecentProducts = async () => {
			logger.info("Cargando productos de la página principal");
			try {
				const [response, loadedImages] = await Promise.all([
					Api<ProductType[]>("/productos"),
					Api<ProductImageType[]>("/productosImagenes"),
				]);
				const recentProducts = response
					.filter((product: ProductType) => product.estaVisible && product.estado === "DISPONIBLE")
					.sort((first: ProductType, second: ProductType) => second.creadoEn.localeCompare(first.creadoEn))
					.slice(0, 3);
				if (isActive) {
					setProducts(recentProducts);
					setImages(loadedImages);
				}
				logger.info(`Productos de la página principal cargados: ${recentProducts.length}`);
			} catch (loadError) {
				const message = loadError instanceof Error ? loadError.message : "Unknown error";
				if (isActive) setError(message);
				logger.error("No se pudieron cargar los productos de la página principal", loadError);
			} finally {
				if (isActive) setIsLoading(false);
			}
		};

		loadRecentProducts();

		return () => {
			isActive = false;
		};
	}, []);

	const firstImageByProduct = useMemo(() => {
		const directory: Record<string, ProductImageType> = {};
		[...images]
			.sort((first: ProductImageType, second: ProductImageType) => first.orden - second.orden)
			.forEach((image: ProductImageType) => {
				const key = String(image.productoId);
				if (!directory[key]) directory[key] = image;
			});
		return directory;
	}, [images]);

	return (
		<View style={styles.section}>
			<View style={styles.container}>
				<LandingParagraph subtitle="VERIFICADOS Y RECIENTES" title="Publicaciones Recientes en el Campus" />
				{isLoading && <Message title="Cargando publicaciones" message="Consultando productos recientes." />}
				{error && !isLoading && <Message title="No se pudieron cargar los productos" message={error} />}
				{!isLoading && !error && products.length === 0 && <Message message="No hay productos disponibles." />}
				<View style={[styles.grid, isMobile && styles.mobileGrid]}>
					{products.map((product) => (
						<CardProduct
							key={product.id}
							image={
								firstImageByProduct[String(product.id)]
									? { uri: firstImageByProduct[String(product.id)].url }
									: undefined
							}
							primaryBadge={siteNames[String(product.sedeId)] ?? "Sede institucional"}
							span={categoryNames[String(product.categoriaId)] ?? "General"}
							title={product.titulo}
							description={product.descripcion}
							price={product.estado}
							onActionPress={() =>
								router.push({ pathname: "/product/[id]", params: { id: String(product.id) } })
							}
							style={styles.card}
						/>
					))}
				</View>
				<View style={styles.footerAction}>
					<ButtonOutline onPress={() => router.push("/marketplace")}>Ver más productos</ButtonOutline>
				</View>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	section: {
		width: "100%",
		paddingVertical: 64,
		paddingHorizontal: spacing["2xl"],
		backgroundColor: colors.background.page,
		borderTopWidth: 1,
		borderBottomWidth: 1,
		borderColor: colors.border.default,
	},

	container: {
		width: "100%",
		maxWidth: 1216,
		alignSelf: "center",
		gap: 40,
	},

	grid: {
		width: "100%",
		flexDirection: "row",
		alignItems: "flex-start",
		gap: spacing.xl,
	},

	mobileGrid: {
		flexDirection: "column",
		alignItems: "center",
	},

	card: {
		flex: 1,
		maxWidth: 380,
	},

	footerAction: {
		width: "100%",
		alignItems: "center",
		paddingTop: spacing.sm,
	},
});
