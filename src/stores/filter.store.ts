import { create } from "zustand";

interface FilterStore {
	search: string;
	selectedSedeId?: number;
	setFilters: ({ search, selectedSedeId }: { search: string; selectedSedeId?: number }) => void;
	clearFilters: () => void;
}

export const useFilterStore = create<FilterStore>((set) => ({
	search: "",
	selectedSedeId: undefined,

	setFilters: ({ search, selectedSedeId }) => {
		set({ search, selectedSedeId });
	},

	clearFilters: () => {
		set({ search: "", selectedSedeId: undefined });
	},
}));
