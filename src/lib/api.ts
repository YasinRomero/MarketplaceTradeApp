import Constants from "expo-constants";
import { Platform } from "react-native";

// En React Native "localhost" apunta al propio dispositivo, no a la PC donde corre json-server.
// - Web: localhost funciona directamente.
// - Emulador Android: la PC es 10.0.2.2.
// - Dispositivo físico (Expo Go): se usa el host desde el cual Expo sirve el bundle.
function resolveApiUrl(): string {
	if (Platform.OS === "web") return "http://localhost:3001";

	const hostUri = Constants.expoConfig?.hostUri;

	if (hostUri) {
		const host = hostUri.split(":")[0];
		if (host && host !== "localhost" && host !== "127.0.0.1") {
			return `http://${host}:3001`;
		}
	}

	if (Platform.OS === "android") return "http://10.0.2.2:3001";

	return "http://localhost:3001";
}

export const API_URL = resolveApiUrl();

export async function Api<T>(path: string, options?: RequestInit): Promise<T> {
	const response = await fetch(`${API_URL}${path}`, options);
	if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
	return response.json() as Promise<T>;
}
