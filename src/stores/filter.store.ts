import { create } from "zustand";

type FilterType = {
	search: string;
	selectedCampusId: number | null;
	selectedCategoryId: number | null;
};

interface FilterStore {
	filters: FilterType;
	setFilters: (filters: Partial<FilterType>) => void;
	clearFilters: () => void;
}

export const useFilterStore = create<FilterStore>((set) => ({
	filters: {
		search: "",
		selectedCampusId: null,
		selectedCategoryId: null,
	},

	setFilters: (filters) => set((state) => ({ filters: { ...state.filters, ...filters } })),
	clearFilters: () => set({ filters: { search: "", selectedCampusId: null, selectedCategoryId: null } }),
}));
