import { API_ORIGIN, API_URL } from "./api-config";
import { useAuthStore } from "@/stores/auth.store";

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
