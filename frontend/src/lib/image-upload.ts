import { API_ORIGIN, API_URL } from "./api-config";
import { useAuthStore } from "@/stores/auth.store";
import type { ImagePickerAsset } from "expo-image-picker";
import { File as ExpoFile } from "expo-file-system";
import { fetch as expoFetch } from "expo/fetch";
import { logger } from "@/lib/logger";

export async function uploadProductImage(file: File): Promise<string> {
	if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
		throw new Error("Selecciona una imagen JPG, PNG, WEBP o GIF.");
	}
	if (file.size > 5 * 1024 * 1024) {
		throw new Error("La imagen no debe superar 5 MB.");
	}

	const token = useAuthStore.getState().token;
	if (!token) throw new Error("Inicia sesión para subir imágenes.");

	const body = new FormData();
	body.append("image", file);

	const response = await fetch(`${API_URL}/imagenes`, {
		method: "POST",
		headers: { Authorization: `Bearer ${token}` },
		body,
	});

	if (!response.ok) {
		const data = await response.json().catch(() => ({}));
		if (response.status === 401 && useAuthStore.getState().token === token) {
			useAuthStore.getState().clearSession();
		}
		throw new Error(data.message ?? "No se pudo subir la imagen.");
	}

	const data: { path?: string } = await response.json();
	if (!data.path || !/^\/api\/imagenes\/[0-9a-f-]{36}\.(jpg|png|webp|gif)$/.test(data.path)) {
		throw new Error("La respuesta del servidor no contiene una imagen válida.");
	}
	return `${API_ORIGIN}${data.path}`;
}

/** Expo SDK 58: FormData requires a real Blob/File, not React Native's legacy {uri,name,type} object. */
export async function uploadNativeProductImage(asset: ImagePickerAsset): Promise<string> {
	const type = asset.mimeType ?? "image/jpeg";
	if (!["image/jpeg", "image/png", "image/webp"].includes(type)) {
		throw new Error("La cámara produjo un formato no admitido.");
	}
	if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
		throw new Error("La fotografía supera los 5 MB. Intenta reducir su tamaño.");
	}
	const token = useAuthStore.getState().token;
	if (!token) throw new Error("Inicia sesión para publicar fotografías.");
	const extension = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
	const nativeFile = new ExpoFile(asset.uri);
	if (!nativeFile.exists) {
		throw new Error("No se encontró la fotografía capturada.");
	}
	const form = new FormData();
	form.append("image", nativeFile, `producto-${Date.now()}.${extension}`);
	let response: Response;
	try {
		response = await expoFetch(`${API_URL}/imagenes`, {
			method: "POST",
			headers: { Authorization: `Bearer ${token}` },
			body: form,
		});
	} catch (error) {
		logger.error("Error de red al subir fotografía móvil", error);
		throw new Error("No se pudo conectar con el servidor para subir la fotografía.");
	}
	if (!response.ok) {
		const result = await response.json().catch(() => ({}));
		if (response.status === 401 && useAuthStore.getState().token === token) {
			useAuthStore.getState().clearSession();
		}
		throw new Error(result.message ?? `No se pudo subir la fotografía (HTTP ${response.status}).`);
	}
	const result: { path?: string } = await response.json();
	if (!result.path || !/^\/api\/imagenes\/[0-9a-f-]{36}\.(jpg|png|webp|gif)$/.test(result.path)) {
		throw new Error("La respuesta del servidor no contiene una ruta de imagen válida.");
	}
	return `${API_ORIGIN}${result.path}`;
}
