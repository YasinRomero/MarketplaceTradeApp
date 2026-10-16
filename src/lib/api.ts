import Constants from "expo-constants";
import { Platform } from "react-native";
import { useAuthStore } from "@/stores/auth.store";

function resolveApiOrigin(): string {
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

export const API_ORIGIN = resolveApiOrigin();
export const API_URL = `${API_ORIGIN}/api`;

interface ApiErrorBody {
	message?: string;
	details?: unknown;
}

export async function Api<T>(path: string, options: RequestInit = {}): Promise<T> {
	const token = useAuthStore.getState().token;
	const headers = new Headers(options.headers);

	if (options.body && !headers.has("Content-Type")) {
		headers.set("Content-Type", "application/json");
	}

	if (token && !headers.has("Authorization")) {
		headers.set("Authorization", `Bearer ${token}`);
	}

	const response = await fetch(`${API_URL}${path}`, {
		...options,
		headers,
	});

	const contentType = response.headers.get("content-type") ?? "";
	const body = contentType.includes("application/json") ? await response.json() : null;

	if (!response.ok) {
		const errorBody = body as ApiErrorBody | null;
		throw new Error(errorBody?.message ?? `${response.status} ${response.statusText}`);
	}

	return body as T;
}
