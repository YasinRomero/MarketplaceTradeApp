import { Footer } from "@/components/common/Footer";
import { Header } from "@/components/common/Header";
import { PublicationsSection } from "@/components/sections/Publications/PublicationsSection";
import { useAuthStore } from "@/stores/auth.store";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { ScrollView, StyleSheet } from "react-native";

export default function PublicationsScreen() {
	const router = useRouter();
	const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
	const isHydrated = useAuthStore((state) => state.isHydrated);

	useEffect(() => {
		if (isHydrated && !isAuthenticated) router.replace("/auth");
	}, [isAuthenticated, isHydrated, router]);

	if (!isHydrated || !isAuthenticated) return null;

	return (
		<ScrollView style={styles.screen} contentContainerStyle={styles.contentContainer} stickyHeaderIndices={[0]}>
			<Header />
			<PublicationsSection />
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
