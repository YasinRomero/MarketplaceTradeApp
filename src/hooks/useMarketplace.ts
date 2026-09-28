import { Api } from "@/lib/api";
import { PRODUCT_STATUSES } from "@/lib/constants";
import { logger } from "@/lib/logger";
import { ProductImageType, ProductType } from "@/schemas/product.schema";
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
			const [productsResponse, imagesResponse] = await Promise.all([
				Api<ProductType[]>("/productos"),
				Api<ProductImageType[]>("/productosImagenes"),
			]);

			const search = filters.search.trim().toLowerCase();

			const filteredProducts = productsResponse
				.filter((product) => {
					const isAvailable = product.estaVisible && product.estado === PRODUCT_STATUSES.DISPONIBLE;

					const matchesCampus =
						filters.selectedCampusId === null || Number(product.sedeId) === filters.selectedCampusId;

					const matchesCategory =
						filters.selectedCategoryId === null ||
						Number(product.categoriaId) === filters.selectedCategoryId;

					const matchesSearch =
						!search ||
						product.titulo.toLowerCase().includes(search) ||
						product.descripcion.toLowerCase().includes(search);

					return isAvailable && matchesCampus && matchesCategory && matchesSearch;
				})
				.map((product) => ({
					...product,
					image: imagesResponse
						.filter((image) => String(image.productoId) === String(product.id))
						.sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0)),
				}));

			setProducts(filteredProducts);

			logger.info(`Productos del marketplace cargados: ${filteredProducts.length}`);
		} catch (error) {
			const message = error instanceof Error ? error.message : "No se pudieron cargar los productos.";

			setProducts([]);
			setError(message);

			logger.error("No se pudieron cargar los productos del marketplace", error);
		} finally {
			setIsLoading(false);
		}
	};

	return {
		products,
		isLoading,
		error,
		loadProducts,
	};
}
