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
	setSession: (currentUser: UserSessionType, token: string) => void;
	clearSession: () => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
	token: null,
	currentUser: null,
	isAuthenticated: false,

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
			logger.error("Failed to persist session", error);
		}

		set({ currentUser, token, isAuthenticated: true });
	},

	clearSession: () => {
		try {
			getSessionStorage()?.removeItem(SESSION_STORAGE_KEY);
		} catch {
			logger.error("Failed to clear session");
		}

		set({ currentUser: null, token: null, isAuthenticated: false });
	},
}));
