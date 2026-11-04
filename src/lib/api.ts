import { useAuthStore } from "@/stores/auth.store";

// Each deployment supplies the real backend origin (e.g. http://BACKEND_VM_IP:3001).
export const API_ORIGIN = (process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3001").replace(/\/$/, "").replace(/\/api$/, "");
const API_URL = `${API_ORIGIN}/api`;

export async function Api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = useAuthStore.getState().token;
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message ?? `HTTP ${response.status} en ${path}`);
  }
  return response.json() as Promise<T>;
}
