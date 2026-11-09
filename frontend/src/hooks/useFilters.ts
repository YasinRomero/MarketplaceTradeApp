import { DEFAULT_CAMPUS } from "@/lib/constants";
import { useCatalogStore } from "@/stores/catalog.store";
import { useFilterStore } from "@/stores/filter.store";

const DEFAULT_CATEGORY = "Todas las categorías";

export function useFilters() {
	const filters = useFilterStore((state) => state.filters);
	const setFilters = useFilterStore((state) => state.setFilters);
	const clearFilters = useFilterStore((state) => state.clearFilters);
	const campuses = useCatalogStore((state) => state.campuses);
	const categories = useCatalogStore((state) => state.categories);

	const activeCampuses = campuses.filter((campus) => campus.estaActivo);
	const activeCategories = categories.filter((category) => category.estaActivo);

	const selectedCampusName =
		activeCampuses.find((campus) => Number(campus.id) === Number(filters.selectedCampusId))?.nombre ??
		DEFAULT_CAMPUS;
	const selectedCategoryName =
		activeCategories.find((category) => Number(category.id) === Number(filters.selectedCategoryId))?.nombre ??
		DEFAULT_CATEGORY;

	const campusOptions = [DEFAULT_CAMPUS, ...activeCampuses.map((campus) => campus.nombre)];
	const categoryOptions = [DEFAULT_CATEGORY, ...activeCategories.map((category) => category.nombre)];

	const setSearch = (search: string) => {
		setFilters({ search });
	};

	const setCampus = (campusName: string) => {
		if (campusName === DEFAULT_CAMPUS) return setFilters({ selectedCampusId: null });
		const campus = activeCampuses.find((item) => item.nombre === campusName);
		setFilters({ selectedCampusId: campus ? Number(campus.id) : null });
	};

	const setCategory = (categoryName: string) => {
		if (categoryName === DEFAULT_CATEGORY) return setFilters({ selectedCategoryId: null });
		const category = activeCategories.find((item) => item.nombre === categoryName);
		setFilters({ selectedCategoryId: category ? Number(category.id) : null });
	};

	return {
		filters,
		selectedCampusName,
		selectedCategoryName,
		campusOptions,
		categoryOptions,
		setSearch,
		setCampus,
		setCategory,
		clearFilters,
	};
}
