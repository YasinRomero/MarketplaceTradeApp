import { Api } from "@/lib/api";
import { logger } from "@/lib/logger";
import { CampusType } from "@/schemas/campus.scheme";
import { CategoryType } from "@/schemas/category.schema";
import { create } from "zustand";

interface CatalogStore {
	categories: CategoryType[];
	campuses: CampusType[];
	isLoading: boolean;
	error: string | null;
	loadCatalogs: () => Promise<void>;
}

export const useCatalogStore = create<CatalogStore>((set) => ({
	categories: [],
	campuses: [],
	isLoading: false,
	error: null,

	loadCatalogs: async () => {
		set({
			isLoading: true,
			error: null,
		});

		logger.info("Cargando categorías y sedes");

		try {
			const [categories, campuses] = await Promise.all([
				Api<CategoryType[]>("/categorias"),
				Api<CampusType[]>("/sedes"),
			]);

			set({ categories, campuses });
			logger.info(`Catálogos cargados: ${categories.length} categorías y ${campuses.length} sedes`);
		} catch (error) {
			const message = error instanceof Error ? error.message : "No se pudieron cargar los catálogos.";
			set({ error: message });
			logger.error("No se pudieron cargar las categorías y sedes", error);
		} finally {
			set({ isLoading: false });
		}
	},
}));
