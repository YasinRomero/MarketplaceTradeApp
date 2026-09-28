import { Footer } from "@/components/common/Footer";
import { Header } from "@/components/common/Header";
import { MarketplaceProductsSection } from "@/components/sections/Marketplace/MarketplaceProductsSection";
import { MarketplaceSection } from "@/components/sections/Marketplace/MarketplaceSection";
import { Api } from "@/lib/api";
import { logger } from "@/lib/logger";
import { ProductType } from "@/schemas/product.schema";
import { useCatalogStore } from "@/stores/catalog.store";
import { useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet } from "react-native";

export default function MarketplaceScreen() {
	const campuses = useCatalogStore((state) => state.campuses);
	const [products, setProducts] = useState<ProductType[]>([]);
	const [search, setSearch] = useState("");
	const [selectedSede, setSelectedSede] = useState("Selecciona una sede");
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		const loadProducts = async () => {
			setIsLoading(true);
			setError(null);

			logger.info("Loading marketplace products");

			try {
				const response = await Api<ProductType[]>("/productos");
				setProducts(response);
				logger.info(`Marketplace products loaded: ${response.length}`);
			} catch (loadError) {
				const message = loadError instanceof Error ? loadError.message : "No se pudo cargar el marketplace.";
				setError(message);
				logger.error("Failed to load marketplace products", loadError);
			} finally {
				setIsLoading(false);
			}
		};

		loadProducts();
	}, []);

	const selectedSedeId = useMemo(() => {
		if (selectedSede === "Selecciona una sede") return null;
		return campuses.find((campus) => campus.nombre === selectedSede)?.id ?? null;
	}, [campuses, selectedSede]);

	const filteredProducts = useMemo(() => {
		const normalizedSearch = search.trim().toLowerCase();

		return products.filter((product) => {
			const matchesAvailability = product.estaVisible && product.estado === "DISPONIBLE";

			const matchesSearch =
				!normalizedSearch ||
				product.titulo.toLowerCase().includes(normalizedSearch) ||
				product.descripcion.toLowerCase().includes(normalizedSearch);

			const matchesSede = selectedSedeId === null || String(product.sedeId) === String(selectedSedeId);

			return matchesAvailability && matchesSearch && matchesSede;
		});
	}, [products, search, selectedSedeId]);

	return (
		<ScrollView style={styles.screen} contentContainerStyle={styles.contentContainer} stickyHeaderIndices={[0]}>
			<Header />

			<MarketplaceSection
				search={search}
				onSearchChange={setSearch}
				onSearch={setSearch}
				selectedSede={selectedSede}
				onSedeChange={setSelectedSede}
			/>

			<MarketplaceProductsSection products={filteredProducts} isLoading={isLoading} error={error} />

			<Footer />
		</ScrollView>
	);
}

const styles = StyleSheet.create({
	screen: {
		width: "100%",
		flex: 1,
	},
	contentContainer: {
		flexGrow: 1,
	},
});
