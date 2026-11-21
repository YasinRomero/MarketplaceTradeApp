import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { logger } from "@/lib/logger";

export interface MarketplaceNotification {
	title: string;
	body: string;
	url?: string;
}

if (Platform.OS !== "web") {
	Notifications.setNotificationHandler({
		handleNotification: async () => ({
			shouldShowBanner: true,
			shouldShowList: true,
			shouldPlaySound: false,
			shouldSetBadge: false,
		}),
	});
}

export async function requestMarketplaceNotificationPermission(): Promise<boolean> {
	if (Platform.OS === "web") return false;
	try {
		if (Platform.OS === "android") {
			try {
				await Notifications.setNotificationChannelAsync("intercambios", {
					name: "Intercambios y mensajes",
					importance: Notifications.AndroidImportance.DEFAULT,
				});
			} catch (error) {
				// Algunas versiones de Expo Go rechazan la creación de canales.
				// Aun así, consultar el permiso y probar una notificación local puede funcionar.
				logger.warn("No se pudo crear el canal de notificaciones Android", error);
			}
		}
		let permission = await Notifications.getPermissionsAsync();
		if (!permission.granted && permission.canAskAgain) {
			permission = await Notifications.requestPermissionsAsync();
		}
		if (!permission.granted) {
			logger.warn("Notificaciones locales desactivadas: permiso denegado");
			return false;
		}
		return true;
	} catch (error) {
		logger.error("No fue posible configurar notificaciones locales", error);
		return false;
	}
}

export async function showMarketplaceNotification(event: MarketplaceNotification): Promise<boolean> {
	if (Platform.OS === "web") return false;
	try {
		const granted = await Notifications.getPermissionsAsync();
		if (!granted.granted) {
			logger.warn("Evento recibido sin permiso para notificar");
			return false;
		}
		await Notifications.scheduleNotificationAsync({
			content: {
				title: event.title,
				body: event.body,
				data: event.url ? { url: event.url } : {},
			},
			trigger: null,
		});
		logger.info("Notificación local del marketplace presentada");
		return true;
	} catch (error) {
		logger.error("Falló la notificación local del marketplace", error);
		return false;
	}
}
