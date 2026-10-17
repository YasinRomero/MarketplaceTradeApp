import { useAuthStore } from "@/stores/auth.store";

const API_URL = "http://localhost:3001/api";

export async function Api<T>(path: string, options: RequestInit = {}): Promise<T> {
	const token = useAuthStore.getState().token;
	const response = await fetch(`${API_URL}${path}`, {
		...options,
		headers: {
			"Content-Type": "application/json",
			...(token && { Authorization: `Bearer ${token}` }),
			...options.headers,
		},
	});

	if (!response.ok) {
		const error = await response.json();
		throw new Error(error.message || "Error al consumir la API");
	}

	return response.json();
}
