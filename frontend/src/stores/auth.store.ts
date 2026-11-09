import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "@/lib/api-config";
import { logger } from "@/lib/logger";
import { UserSessionSchema, UserSessionType } from "@/schemas/auth.schema";
import { create } from "zustand";

const SESSION_STORAGE_KEY = "intido-session";

interface AuthStore {
	currentUser: UserSessionType | null;
	token: string | null;
	isAuthenticated: boolean;
	isHydrated: boolean;
	setSession: (currentUser: UserSessionType, token: string) => void;
	clearSession: () => void;
	restoreSession: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>((set) => ({
	token: null,
	currentUser: null,
	isAuthenticated: false,
	isHydrated: false,

	setSession: (currentUser, token) => {
		set({ currentUser, token, isAuthenticated: true, isHydrated: true });

		void AsyncStorage.setItem(
			SESSION_STORAGE_KEY,
			JSON.stringify({ currentUser, token }),
		).catch((error) => {
			logger.error("No se pudo guardar la sesión", error);
		});
	},

	clearSession: () => {
		set({ currentUser: null, token: null, isAuthenticated: false, isHydrated: true });

		void AsyncStorage.removeItem(SESSION_STORAGE_KEY).catch((error) => {
			logger.error("No se pudo borrar la sesión", error);
		});
	},

	restoreSession: async () => {
		if (useAuthStore.getState().isHydrated) return;

		try {
			const rawSession = await AsyncStorage.getItem(SESSION_STORAGE_KEY);

			if (rawSession) {
				const savedSession: unknown = JSON.parse(rawSession);
				const storedToken = typeof savedSession === "object" && savedSession !== null &&
					"token" in savedSession && typeof savedSession.token === "string"
					? savedSession.token : null;

				if (storedToken) {
					// AUTH: Confirm the JWT and current role with the backend before restoring.
					const response = await fetch(`${API_URL}/auth/me`, {
						headers: { Authorization: `Bearer ${storedToken}` },
					});

					if (response.status === 401 || response.status === 403) {
						await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
						logger.warn("Sesión guardada rechazada; es necesario iniciar sesión nuevamente");
					} else if (!response.ok) {
						throw new Error(`No se pudo validar la sesión (HTTP ${response.status}).`);
					} else {
						const authenticatedUser = UserSessionSchema.parse(await response.json());
						if (useAuthStore.getState().isHydrated) return;
						set({
							currentUser: authenticatedUser,
							token: storedToken,
							isAuthenticated: true,
							isHydrated: true,
						});
						logger.info("Sesión JWT restaurada y validada con el backend");
						return;
					}
				} else {
					await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
				}
			}
		} catch (error) {
			// A network outage must not turn an unverified session into an authenticated one.
			logger.warn("No se pudo verificar la sesión guardada con el backend", error);
		}

		if (!useAuthStore.getState().isHydrated) {
			set({ currentUser: null, token: null, isAuthenticated: false, isHydrated: true });
		}
	},
}));
