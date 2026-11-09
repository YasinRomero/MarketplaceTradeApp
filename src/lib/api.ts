import { useAuthStore } from "@/stores/auth.store";
import { logger } from "@/lib/logger";
import { API_URL } from "@/lib/api-config";

export { API_ORIGIN } from "@/lib/api-config";

export async function Api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = useAuthStore.getState().token;
  const method = (options.method ?? "GET").toUpperCase();
  // HTTP: Registrar método, endpoint y resultado sin exponer parámetros privados.
  const destination = `${API_URL}${path.split("?")[0]}`;
  const startedAt = Date.now();

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch (error) {
    logger.error(`HTTP ${method} ${destination} -> ERROR DE RED (${Date.now() - startedAt} ms)`);
    throw error;
  }

  const requestId = response.headers.get("X-Request-ID");
  const result = `HTTP ${method} ${destination} -> ${response.status} (${Date.now() - startedAt} ms)${requestId ? ` | requestId=${requestId}` : ""}`;
  if (response.ok) {
    logger.info(result);
  } else {
    logger.warn(result);
    // AUTH: Clear only the session whose Bearer token was rejected.
    if (response.status === 401 && token && path !== "/auth/login" && path !== "/auth/register" &&
        useAuthStore.getState().token === token) {
      useAuthStore.getState().clearSession();
    }
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message ?? `HTTP ${response.status} en ${path}`);
  }

  return response.json() as Promise<T>;
}
