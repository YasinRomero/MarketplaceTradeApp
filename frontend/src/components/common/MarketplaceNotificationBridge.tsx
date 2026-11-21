import { API_ORIGIN } from "@/lib/api-config";
import { logger } from "@/lib/logger";
import {
	requestMarketplaceNotificationPermission,
	showMarketplaceNotification,
	type MarketplaceNotification,
} from "@/lib/marketplace-notifications";
import { useAuthStore } from "@/stores/auth.store";
import { router } from "expo-router";
import * as Notifications from "expo-notifications";
import { useEffect } from "react";
import { Platform } from "react-native";
import { io } from "socket.io-client";

const allowedUrls = (url: unknown): url is string =>
	typeof url === "string" && (/^\/requests$/.test(url) || /^\/chat\?type=intercambio&id=\d+$/.test(url));

export function MarketplaceNotificationBridge() {
	const token = useAuthStore((state) => state.token);

	useEffect(() => {
		if (Platform.OS === "web" || !token) return;
		let active = true;
		void requestMarketplaceNotificationPermission().then((granted) => {
			if (active && !granted) logger.warn("Se continuará sin notificaciones locales");
		});

		const socket = io(API_ORIGIN, { auth: { token }, transports: ["websocket"] });
		socket.on("marketplace:notification", (event: MarketplaceNotification) => {
			if (!event || typeof event.title !== "string" || typeof event.body !== "string") return;
			void showMarketplaceNotification(event);
		});
		socket.on("connect_error", (error) => {
			logger.warn("Canal de notificaciones no disponible", error.message);
		});
		const responseSubscription = Notifications.addNotificationResponseReceivedListener((response) => {
			const url = response.notification.request.content.data?.url;
			if (allowedUrls(url)) router.push(url as never);
		});
		return () => {
			active = false;
			socket.disconnect();
			responseSubscription.remove();
		};
	}, [token]);

	return null;
}
