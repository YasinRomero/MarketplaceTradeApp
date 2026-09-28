import { Footer } from "@/components/common/Footer";
import { Header } from "@/components/common/Header";
import { HeaderSections } from "@/components/common/HeaderSections";
import { Message } from "@/components/common/Message";
import { Api } from "@/lib/api";
import { EXCHANGE_REQUEST_STATUSES } from "@/lib/constants";
import { logger } from "@/lib/logger";
import { useAuthStore } from "@/stores/auth.store";
import { colors, radius, responsive, spacing, typography } from "@/theme";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";

interface ExchangeRequest {
	id: number;
	usuarioSolicitanteId: number;
	productoSolicitadoId: number;
	productoOfrecidoId: number;
	estado: string;
	creadoEn: string;
}

interface ProductOption {
	id: number;
	titulo: string;
}

export default function RequestsScreen() {
	const router = useRouter();
	const { width } = useWindowDimensions();
	const isTabletDown = responsive.isTabletDown(width);

	const currentUser = useAuthStore((state) => state.currentUser);
	const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
	const isHydrated = useAuthStore((state) => state.isHydrated);

	const [requests, setRequests] = useState<ExchangeRequest[]>([]);
	const [products, setProducts] = useState<ProductOption[]>([]);
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (isHydrated && !isAuthenticated) router.replace("/auth");
	}, [isAuthenticated, isHydrated, router]);

	useEffect(() => {
		if (!currentUser) return;

		let isActive = true;
		const loadRequests = async () => {
			logger.info(`Loading exchange requests for user: ${currentUser.id}`);
			setIsLoading(true);
			setError(null);

			try {
				const [loadedRequests, loadedProducts] = await Promise.all([
					Api<ExchangeRequest[]>("/solicitudesIntercambio"),
					Api<ProductOption[]>("/productos"),
				]);

				if (!isActive) return;

				setRequests(loadedRequests.filter((request) => Number(request.usuarioSolicitanteId) === Number(currentUser.id)));
				setProducts(loadedProducts);
				logger.info(`Exchange requests loaded: ${loadedRequests.length}`);
			} catch (loadError) {
				const message = loadError instanceof Error ? loadError.message : "No se pudieron cargar las solicitudes.";
				if (isActive) setError(message);
				logger.error("Failed to load exchange requests", loadError);
			} finally {
				if (isActive) setIsLoading(false);
			}
		};

		void loadRequests();
		return () => {
			isActive = false;
		};
	}, [currentUser]);

	if (!isHydrated || !isAuthenticated) return null;

	const productTitles = (productId: number) =>
		products.find((product) => Number(product.id) === Number(productId))?.titulo ?? `Producto #${productId}`;

	const statusBadges: Record<string, { label: string; background: string; foreground: string }> = {
		[EXCHANGE_REQUEST_STATUSES.PENDIENTE]: { label: "Pendiente", background: colors.background.subtle, foreground: colors.text.secondary },
		[EXCHANGE_REQUEST_STATUSES.ACEPTADA]: { label: "Aceptada", background: colors.background.subtle, foreground: colors.action.primary },
		[EXCHANGE_REQUEST_STATUSES.RECHAZADA]: { label: "Rechazada", background: colors.background.subtle, foreground: colors.card.red.foreground },
		[EXCHANGE_REQUEST_STATUSES.RETIRADA]: { label: "Retirada", background: colors.background.subtle, foreground: colors.text.secondary },
	};

	return (
		<ScrollView style={styles.screen} contentContainerStyle={styles.contentContainer} stickyHeaderIndices={[0]}>
			<Header />
			<View style={[styles.section, isTabletDown && styles.mobileSection]}>
				<View style={styles.container}>
					<HeaderSections
						size="2xl"
						title="Mis solicitudes"
						description="Solicitudes de intercambio enviadas desde tu cuenta institucional."
					/>

					{isLoading && <Message title="Cargando solicitudes" message="Estamos consultando tus intercambios." />}
					{error && !isLoading && <Message title="No se pudieron cargar las solicitudes" message={error} />}
					{!isLoading && !error && requests.length === 0 && (
						<Message title="Aún no tienes solicitudes" message="Cuando propongas un intercambio aparecerá aquí." />
					)}

					{!isLoading && !error && requests.length > 0 && (
						<View style={styles.list}>
							{requests.map((request) => {
								const badge = statusBadges[request.estado] ?? statusBadges[EXCHANGE_REQUEST_STATUSES.PENDIENTE];
								return (
									<View key={request.id} style={styles.card}>
										<View style={styles.header}>
											<Text style={styles.title}>{`Solicitud #${request.id}`}</Text>
											<View style={[styles.badge, { backgroundColor: badge.background }]}>
												<Text style={[styles.badgeText, { color: badge.foreground }]}>{badge.label}</Text>
											</View>
										</View>

										<Text style={styles.detail}>
											{`Ofreces: ${productTitles(request.productoOfrecidoId)}`}
										</Text>
										<Text style={styles.detail}>
											{`Solicitas: ${productTitles(request.productoSolicitadoId)}`}
										</Text>

										<Pressable
											accessibilityRole="button"
											onPress={() => router.push({ pathname: "/productdetails", params: { id: String(request.productoSolicitadoId) } })}
											style={styles.chatButton}
										>
											<Text style={styles.chatButtonText}>Ver producto solicitado</Text>
										</Pressable>
									</View>
								);
							})}
						</View>
					)}
				</View>
			</View>
			<Footer />
		</ScrollView>
	);
}

const styles = StyleSheet.create({
	screen: {
		width: "100%",
		flex: 1,
	},
	contentContainer: {
		flexGrow: 1,
	},
	section: {
		width: "100%",
		padding: spacing["2xl"],
		backgroundColor: colors.background.page,
	},
	mobileSection: {
		padding: spacing.lg,
	},
	container: {
		width: "100%",
		maxWidth: 1232,
		alignSelf: "center",
		gap: spacing.lg,
	},
	list: {
		width: "100%",
		flexDirection: "row",
		flexWrap: "wrap",
		gap: spacing.lg,
	},
	card: {
		flexGrow: 1,
		flexBasis: 320,
		maxWidth: 380,
		padding: spacing.xl,
		gap: spacing.md,
		backgroundColor: colors.background.surface,
		borderWidth: 1,
		borderColor: colors.border.default,
		borderRadius: radius.xl,
	},
	header: {
		width: "100%",
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
	},
	title: {
		fontFamily: typography.family,
		fontSize: typography.size.md,
		fontWeight: typography.weight.bold,
		color: colors.text.primary,
	},
	badge: {
		paddingVertical: 4,
		paddingHorizontal: 10,
		borderRadius: radius.full,
	},
	badgeText: {
		fontFamily: typography.family,
		fontSize: typography.size.xs,
		fontWeight: typography.weight.semibold,
	},
	detail: {
		fontFamily: typography.family,
		fontSize: typography.size.sm,
		lineHeight: typography.lineHeight.lg,
		color: colors.text.secondary,
	},
	chatButton: {
		width: "100%",
		minHeight: 44,
		alignItems: "center",
		justifyContent: "center",
		marginTop: spacing.xs,
		backgroundColor: colors.action.primary,
		borderRadius: radius.md,
	},
	chatButtonText: {
		fontFamily: typography.family,
		fontSize: typography.size.sm,
		fontWeight: typography.weight.medium,
		color: colors.action.primaryForeground,
	},
});
