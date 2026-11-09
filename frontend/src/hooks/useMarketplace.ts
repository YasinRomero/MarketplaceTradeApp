import { Api } from "@/lib/api";
import { PRODUCT_STATUSES } from "@/lib/constants";
import { logger } from "@/lib/logger";
import { ProductImageType, ProductSchema, ProductType } from "@/schemas/product.schema";
import { useFilterStore } from "@/stores/filter.store";
import { useState } from "react";

export interface MarketplaceProduct extends ProductType {
	image?: ProductImageType[];
}

export function useMarketplace() {
	const filters = useFilterStore((state) => state.filters);
	const [products, setProducts] = useState<MarketplaceProduct[]>([]);
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const loadProducts = async () => {
		setIsLoading(true);
		setError(null);

		try {
			const params = new URLSearchParams({ estado: PRODUCT_STATUSES.DISPONIBLE, estaVisible: "true" });
			if (filters.selectedCampusId !== null) params.set("sedeId", String(filters.selectedCampusId));
			if (filters.selectedCategoryId !== null) params.set("categoriaId", String(filters.selectedCategoryId));
			if (filters.search.trim()) params.set("search", filters.search.trim());

			const response = await Api<unknown[]>(`/productos?${params.toString()}`);
			const loadedProducts = response.map((item) => ProductSchema.parse(item));
			const normalized = loadedProducts.map((product) => ({
				...product,
				image: [...(product.imagenes ?? [])].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0)),
			}));

			setProducts(normalized);
			logger.info(`Productos del marketplace cargados: ${normalized.length}`);
		} catch (loadError) {
			const message = loadError instanceof Error ? loadError.message : "No se pudieron cargar los productos.";
			setProducts([]);
			setError(message);
			logger.error("No se pudieron cargar los productos del marketplace", loadError);
		} finally {
			setIsLoading(false);
		}
	};

	return { products, isLoading, error, loadProducts };
}
