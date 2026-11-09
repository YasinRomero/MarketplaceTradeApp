import { Message } from "@/components/common/Message";
import { ROLES } from "@/lib/constants";
import { useAuthStore } from "@/stores/auth.store";
import { colors, spacing } from "@/theme";
import { Redirect, Slot } from "expo-router";
import { StyleSheet, View } from "react-native";

export default function AdminLayout() {
	const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
	const isHydrated = useAuthStore((state) => state.isHydrated);
	const isAdmin = useAuthStore((state) => state.currentUser?.rol === ROLES.ADMINISTRADOR);

	if (!isHydrated) {
		return null;
	}

	if (!isAuthenticated) {
		return <Redirect href="/auth" />;
	}

	if (!isAdmin) {
		return (
			<View style={styles.restricted}>
				<Message title="Acceso restringido" message="Esta sección es solo para administradores." />
			</View>
		);
	}

	return <Slot />;
}

const styles = StyleSheet.create({
	restricted: {
		flex: 1,
		alignItems: "center",
		justifyContent: "center",
		padding: spacing["2xl"],
		backgroundColor: colors.background.page,
	},
});
