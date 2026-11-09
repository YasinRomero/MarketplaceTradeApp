import { Footer } from "@/components/common/Footer";
import { Header } from "@/components/common/Header";
import { MarketplaceProductsSection } from "@/components/sections/Marketplace/MarketplaceProductsSection";
import { MarketplaceSection } from "@/components/sections/Marketplace/MarketplaceSection";
import { useMarketplace } from "@/hooks/useMarketplace";
import { useEffect } from "react";
import { ScrollView, StyleSheet } from "react-native";

export default function MarketplaceScreen() {
	const { products, isLoading, error, loadProducts } = useMarketplace();

	useEffect(() => {
		loadProducts();
	}, []);

	return (
		<ScrollView style={styles.screen} contentContainerStyle={styles.contentContainer} stickyHeaderIndices={[0]}>
			<Header />
			<MarketplaceSection onSearchClick={loadProducts} />
			<MarketplaceProductsSection products={products} isLoading={isLoading} error={error} />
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
