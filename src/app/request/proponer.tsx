import { Footer } from "@/components/common/Footer";
import { Header } from "@/components/common/Header";
import { ExchangeProposalSection } from "@/components/sections/Exchange/ExchangeProposalSection";
import { useAuthStore } from "@/stores/auth.store";
import { useLocalSearchParams, Redirect, useRouter } from "expo-router";
import { useEffect } from "react";
import { ScrollView, StyleSheet } from "react-native";

// F-10: pantalla para proponer un intercambio desde el detalle de un producto.
export default function ExchangeProposalScreen() {
	const router = useRouter();
	const params = useLocalSearchParams<{ productId?: string }>();
	const productId = Array.isArray(params.productId) ? params.productId[0] : params.productId;

	const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
	const isHydrated = useAuthStore((state) => state.isHydrated);

	useEffect(() => {
		if (isHydrated && !isAuthenticated) router.replace("/auth");
	}, [isAuthenticated, isHydrated, router]);

	if (!isHydrated || !isAuthenticated) return null;

	if (!productId?.trim()) return <Redirect href="/marketplace" />;

	return (
		<ScrollView style={styles.screen} contentContainerStyle={styles.contentContainer} stickyHeaderIndices={[0]}>
			<Header />
			<ExchangeProposalSection productId={productId} />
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
