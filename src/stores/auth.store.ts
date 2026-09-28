import { logger } from "@/lib/logger";
import { UserSessionType } from "@/schemas/auth.schema";
import { create } from "zustand";

const SESSION_STORAGE_KEY = "intido-session";

const getSessionStorage = () => {
	if (typeof globalThis === "undefined" || !("localStorage" in globalThis)) return null;
	return globalThis.localStorage;
};

interface AuthStore {
	currentUser: UserSessionType | null;
	token: string | null;
	isAuthenticated: boolean;
	// Indica si la sesión persistida ya fue restaurada (evita parpadeos y guards prematuros).
	isHydrated: boolean;
	setSession: (currentUser: UserSessionType, token: string) => void;
	clearSession: () => void;
	restoreSession: () => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
	token: null,
	currentUser: null,
	isAuthenticated: false,
	isHydrated: false,

	setSession: (currentUser, token) => {
		try {
			getSessionStorage()?.setItem(
				SESSION_STORAGE_KEY,
				JSON.stringify({
					currentUser,
					token,
				}),
			);
		} catch (error) {
			logger.error("No se pudo guardar la sesión", error);
		}

		set({ currentUser, token, isAuthenticated: true, isHydrated: true });
	},

	clearSession: () => {
		try {
			getSessionStorage()?.removeItem(SESSION_STORAGE_KEY);
		} catch {
			logger.error("No se pudo borrar la sesión");
		}

		set({ currentUser: null, token: null, isAuthenticated: false, isHydrated: true });
	},

	restoreSession: () => {
		if (useAuthStore.getState().isHydrated) return;

		try {
			const rawSession = getSessionStorage()?.getItem(SESSION_STORAGE_KEY);

			if (rawSession) {
				const parsedSession = JSON.parse(rawSession) as { currentUser: UserSessionType; token: string };

				if (parsedSession.currentUser && parsedSession.token) {
					set({
						currentUser: parsedSession.currentUser,
						token: parsedSession.token,
						isAuthenticated: true,
						isHydrated: true,
					});
					logger.info("Sesión restaurada");
					return;
				}
			}
		} catch (error) {
			logger.error("No se pudo restaurar la sesión", error);
		}

		set({ isHydrated: true });
	},
}));
