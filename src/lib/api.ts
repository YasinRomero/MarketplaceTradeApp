export const API_URL = "http://localhost:3001";

export async function Api<T>(path: string, options?: RequestInit): Promise<T> {
	const response = await fetch(`${API_URL}${path}`, options);
	if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
	return response.json() as Promise<T>;
}
