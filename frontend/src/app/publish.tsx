import { Footer } from "@/components/common/Footer";
import { Header } from "@/components/common/Header";
import { PublishProductSection } from "@/components/sections/PublishProduct/PublishProductSection";
import { TitlePublishSection } from "@/components/sections/PublishProduct/TitlePublishSection";
import { useAuthStore } from "@/stores/auth.store";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect } from "react";
import { ScrollView, StyleSheet } from "react-native";

export default function HomeScreen() {
	const router = useRouter();
	const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
	const isHydrated = useAuthStore((state) => state.isHydrated);
	const { productId } = useLocalSearchParams<{ productId?: string }>();
	const resolvedProductId = Array.isArray(productId) ? productId[0] : productId;

	useEffect(() => {
		if (isHydrated && !isAuthenticated) router.replace("/auth");
	}, [isAuthenticated, isHydrated, router]);

	if (!isHydrated || !isAuthenticated) return null;

	return (
		<ScrollView style={styles.screen} contentContainerStyle={styles.contentContainer} stickyHeaderIndices={[0]}>
			<Header />
			<TitlePublishSection />
			<PublishProductSection productId={resolvedProductId?.trim() || undefined} />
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
