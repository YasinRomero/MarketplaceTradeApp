import { HeaderSections } from "@/components/common/HeaderSections";
import { Message } from "@/components/common/Message";
import { BadgeBlack } from "@/components/ui/Badge/BadgeBlack";
import { BadgeWhite } from "@/components/ui/Badge/BadgeWhite";
import { ButtonOutline, ButtonRounded } from "@/components/ui/Button";
import { Api } from "@/lib/api";
import { logger } from "@/lib/logger";
import { ApiId, ProductSchema, ProductType } from "@/schemas/product.schema";
import { useAuthStore } from "@/stores/auth.store";
import { colors, radius, responsive, spacing, typography } from "@/theme";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { StyleProp, StyleSheet, Text, useWindowDimensions, View, ViewStyle } from "react-native";

export interface PublicationsSectionProps {
	style?: StyleProp<ViewStyle>;
}

export function PublicationsSection({ style }: PublicationsSectionProps) {
	const router = useRouter();
	const { width } = useWindowDimensions();
	const isTabletDown = responsive.isTabletDown(width);
	const currentUser = useAuthStore((state) => state.currentUser);
	const [products, setProducts] = useState<ProductType[]>([]);
	const [isLoading, setIsLoading] = useState(false);
	const [changingVisibilityId, setChangingVisibilityId] = useState<ApiId | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);

	useEffect(() => {
		if (!currentUser) return;
		let isActive = true;

		const loadOwnedProducts = async () => {
			setIsLoading(true);
			setError(null);

			try {
				const response = await Api<unknown[]>(`/productos?usuarioId=${encodeURIComponent(String(currentUser.id))}`);
				const loadedProducts = response.map((item) => ProductSchema.parse(item));
				if (isActive) setProducts(loadedProducts);
				logger.info(`Publicaciones del usuario cargadas: ${loadedProducts.length}`);
			} catch (loadError) {
				const message = loadError instanceof Error ? loadError.message : "No se pudieron cargar las publicaciones.";
				if (isActive) setError(message);
				logger.error("No se pudieron cargar las publicaciones del usuario", loadError);
			} finally {
				if (isActive) setIsLoading(false);
			}
		};

		void loadOwnedProducts();
		return () => {
			isActive = false;
		};
	}, [currentUser]);

	const handleVisibilityChange = async (product: ProductType) => {
		if (!currentUser || changingVisibilityId !== null || product.estado !== "DISPONIBLE") return;
		setError(null);
		setSuccess(null);
		setChangingVisibilityId(product.id);

		const action = product.estaVisible ? "ocultar" : "mostrar";
		try {
			const updatedProduct = ProductSchema.parse(
				await Api<ProductType>(`/productos/${encodeURIComponent(String(product.id))}/${action}`, {
					method: "PATCH",
				}),
			);
			setProducts((current) =>
				current.map((item) => (String(item.id) === String(updatedProduct.id) ? updatedProduct : item)),
			);
			setSuccess(`La publicación "${updatedProduct.titulo}" ahora está ${updatedProduct.estaVisible ? "visible" : "oculta"}.`);
		} catch (changeError) {
			const message = changeError instanceof Error ? changeError.message : "No se pudo actualizar la visibilidad.";
			setError(message);
			logger.error("No se pudo actualizar la visibilidad de la publicación", changeError);
		} finally {
			setChangingVisibilityId(null);
		}
	};

	return (
		<View style={[styles.section, isTabletDown && styles.mobileSection, style]}>
			<View style={styles.container}>
				<HeaderSections
					size="2xl"
					title="Mis publicaciones"
					description="Consulta publicaciones visibles y ocultas pertenecientes a tu cuenta."
				/>
				{!currentUser && <Message title="Inicia sesión para continuar" message="Solo puedes administrar tus propias publicaciones." />}
				{currentUser && isLoading && <Message title="Cargando publicaciones" message="Estamos consultando tus productos." />}
				{currentUser && error && <Message title="No se pudo completar la acción" message={error} />}
				{success && <Message title="Publicación actualizada" message={success} />}
				{currentUser && !isLoading && !error && products.length === 0 && <Message title="Aún no tienes publicaciones" message="Tus productos aparecerán aquí." />}
				{currentUser && !isLoading && products.length > 0 && (
					<View style={styles.grid}>
						{products.map((product) => {
							const image = [...(product.imagenes ?? [])].sort((first, second) => (first.orden ?? 0) - (second.orden ?? 0))[0];
							return (
								<View key={String(product.id)} style={styles.card}>
									{image ? <Image source={{ uri: image.url }} contentFit="contain" style={styles.image} /> : <View style={styles.imagePlaceholder}><Text style={styles.description}>Sin imagen</Text></View>}
									<View style={styles.badges}>
										<BadgeBlack>{product.estado}</BadgeBlack>
										<BadgeWhite>{product.estaVisible ? "Visible" : "Oculto"}</BadgeWhite>
									</View>
									<Text style={styles.category}>{product.categoria?.nombre ?? "General"}</Text>
									<Text style={styles.title}>{product.titulo}</Text>
									<Text style={styles.description}>{product.descripcion}</Text>
									<View style={styles.actions}>
										<ButtonOutline onPress={() => router.push({ pathname: "/product/[id]", params: { id: String(product.id) } })}>Ver</ButtonOutline>
										{product.estado === "DISPONIBLE" && (
											<>
												<ButtonRounded onPress={() => router.push({ pathname: "/publish", params: { productId: String(product.id) } })}>Editar</ButtonRounded>
												<ButtonOutline disabled={changingVisibilityId !== null} onPress={() => void handleVisibilityChange(product)}>
													{String(changingVisibilityId) === String(product.id)
														? "Actualizando..."
														: product.estaVisible ? "Ocultar" : "Mostrar"}
												</ButtonOutline>
											</>
										)}
									</View>
								</View>
							);
						})}
					</View>
				)}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	section: { width: "100%", padding: spacing["2xl"], backgroundColor: colors.background.page },
	mobileSection: { padding: spacing.lg },
	container: { width: "100%", maxWidth: 1232, alignSelf: "center", gap: spacing.lg },
	grid: { width: "100%", flexDirection: "row", flexWrap: "wrap", gap: spacing.xl },
	card: { flexGrow: 1, flexBasis: 320, maxWidth: 380, padding: spacing.xl, gap: spacing.md, backgroundColor: colors.background.surface, borderWidth: 1, borderColor: colors.border.default, borderRadius: radius.xl },
	image: { width: "100%", height: 180, borderRadius: radius.lg },
	imagePlaceholder: { width: "100%", height: 180, alignItems: "center", justifyContent: "center", backgroundColor: colors.background.subtle, borderRadius: radius.lg },
	badges: { flexDirection: "row", justifyContent: "space-between", gap: spacing.sm },
	category: { fontFamily: typography.family, fontSize: typography.size.xs, color: colors.text.secondary },
	title: { fontFamily: typography.family, fontSize: typography.size.md, fontWeight: typography.weight.bold, color: colors.text.primary },
	description: { fontFamily: typography.family, fontSize: typography.size.sm, lineHeight: typography.lineHeight.lg, color: colors.text.secondary },
	actions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
});
