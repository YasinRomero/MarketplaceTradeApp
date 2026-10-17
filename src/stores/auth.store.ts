import AsyncStorage from "@react-native-async-storage/async-storage";
import { logger } from "@/lib/logger";
import { UserSessionType } from "@/schemas/auth.schema";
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
				const parsedSession = JSON.parse(rawSession) as { currentUser?: UserSessionType; token?: string };

				if (parsedSession.currentUser && parsedSession.token) {
					set({
						currentUser: parsedSession.currentUser,
						token: parsedSession.token,
						isAuthenticated: true,
						isHydrated: true,
					});
					logger.info("Sesión restaurada desde AsyncStorage");
					return;
				}
			}
		} catch (error) {
			logger.error("No se pudo restaurar la sesión", error);
		}

		set({ currentUser: null, token: null, isAuthenticated: false, isHydrated: true });
	},
}));
