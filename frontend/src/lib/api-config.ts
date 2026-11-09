// Shared API URL without importing the authenticated client or the session store.
export const API_ORIGIN = (process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3001")
  .replace(/\/$/, "")
  .replace(/\/api$/, "");

export const API_URL = `${API_ORIGIN}/api`;
