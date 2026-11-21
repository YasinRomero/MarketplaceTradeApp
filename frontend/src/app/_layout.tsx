import { useAuthStore } from "@/stores/auth.store";
import { MarketplaceNotificationBridge } from "@/components/common/MarketplaceNotificationBridge";
import { useCatalogStore } from "@/stores/catalog.store";
import { useFonts } from "expo-font";
import { Slot } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import "../global.css";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
	const loadCatalogs = useCatalogStore((state) => state.loadCatalogs);
	const restoreSession = useAuthStore((state) => state.restoreSession);

	const [loaded, error] = useFonts({
		"Plus Jakarta Sans": require("../../assets/fonts/PlusJakartaSans-VariableFont.ttf"),
	});

	useEffect(() => {
		if (loaded || error) SplashScreen.hideAsync();
	}, [loaded, error]);

	useEffect(() => {
		loadCatalogs();
		restoreSession();
	}, [loadCatalogs, restoreSession]);

	if (!loaded && !error) return null;

	return <><MarketplaceNotificationBridge /><Slot /></>;
}
