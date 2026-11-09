import { Footer } from "@/components/common/Footer";
import { Header } from "@/components/common/Header";
import { Message } from "@/components/common/Message";
import { AdminUsersSection } from "@/components/sections/Admin/AdminUsersSection";
import { ROLES } from "@/lib/constants";
import { useAuthStore } from "@/stores/auth.store";
import { colors, spacing } from "@/theme";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

export default function AdminUsersScreen() {
	const router = useRouter();
	const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
	const isHydrated = useAuthStore((state) => state.isHydrated);
	const isAdmin = useAuthStore((state) => state.currentUser?.rol === ROLES.ADMINISTRADOR);

	useEffect(() => {
		if (isHydrated && !isAuthenticated) router.replace("/auth");
	}, [isAuthenticated, isHydrated, router]);

	if (!isHydrated || !isAuthenticated) return null;

	return (
		<ScrollView style={styles.screen} contentContainerStyle={styles.contentContainer} stickyHeaderIndices={[0]}>
			<Header />
			{isAdmin ? (
				<AdminUsersSection />
			) : (
				<View style={styles.restricted}>
					<Message title="Acceso restringido" message="Esta sección es solo para administradores." />
				</View>
			)}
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
	restricted: {
		flex: 1,
		justifyContent: "center",
		padding: spacing["2xl"],
		backgroundColor: colors.background.page,
	},
});
