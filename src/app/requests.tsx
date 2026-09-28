import { Footer } from "@/components/common/Footer";
import { Header } from "@/components/common/Header";
import { HeaderSections } from "@/components/common/HeaderSections";
import { Message } from "@/components/common/Message";
import { Tab } from "@/components/common/Tab";
import { ButtonOutline, ButtonRounded } from "@/components/ui/Button";
import { Api } from "@/lib/api";
import { EXCHANGE_REQUEST_STATUSES } from "@/lib/constants";
import { logger } from "@/lib/logger";
import { ApiId } from "@/schemas/product.schema";
import { useAuthStore } from "@/stores/auth.store";
import { colors, radius, responsive, spacing, typography } from "@/theme";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";

interface ExchangeRequest {
	id: ApiId;
	usuarioSolicitanteId: ApiId;
	productoSolicitadoId: ApiId;
	productoOfrecidoId: ApiId;
	estado: string;
	creadoEn: string;
	actualizadoEn: string | null;
}

interface ProductOption {
	id: ApiId;
	usuarioId: ApiId;
	titulo: string;
}

// I09: menú interno que diferencia solicitudes recibidas y enviadas.
type RequestTabId = "recibidas" | "enviadas";

const requestTabs: { id: RequestTabId; label: string }[] = [
	{ id: "enviadas", label: "Enviadas" },
	{ id: "recibidas", label: "Recibidas" },
];

// Los ids de db.json pueden ser numéricos o alfanuméricos: siempre se comparan como texto.
const sameId = (first: ApiId | undefined, second: ApiId | undefined) => String(first) === String(second);

// Limpieza defensiva: descarta caracteres inválidos heredados en ids ya guardados (ej. "1)" → "1").
const sanitizeProductId = (productId: ApiId): string => {
	const cleanId = String(productId)
		.trim()
		.replace(/[^A-Za-z0-9_-]/g, "");
	if (cleanId !== String(productId)) {
		logger.warn(
			`Identificador de producto de solicitud corregido: guardado="${productId}", corregido="${cleanId}"`,
		);
	}
	return cleanId;
};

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
	const [actionError, setActionError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);
	const [isActingRequestId, setIsActingRequestId] = useState<ApiId | null>(null);
	// I09: menú interno para diferenciar solicitudes recibidas y enviadas.
	const [selectedTab, setSelectedTab] = useState<RequestTabId>("enviadas");

	useEffect(() => {
		if (isHydrated && !isAuthenticated) router.replace("/auth");
	}, [isAuthenticated, isHydrated, router]);

	useEffect(() => {
		if (!currentUser) return;

		let isActive = true;
		const loadRequests = async () => {
			logger.info(`Cargando solicitudes de intercambio del usuario: ${currentUser.id}`);
			setIsLoading(true);
			setError(null);

			try {
				const [loadedRequests, loadedProducts] = await Promise.all([
					Api<ExchangeRequest[]>("/solicitudesIntercambio"),
					Api<ProductOption[]>("/productos"),
				]);

				if (!isActive) return;

				// I09: se conservan todas las solicitudes; el menú Recibidas/Enviadas decide cuáles se muestran.
				setRequests(loadedRequests);
				setProducts(loadedProducts);

				const sentCount = loadedRequests.filter((request) =>
					sameId(request.usuarioSolicitanteId, currentUser.id),
				).length;
				const receivedCount = loadedRequests.filter((request) => {
					if (sameId(request.usuarioSolicitanteId, currentUser.id)) return false;
					const target = loadedProducts.find((product) =>
						sameId(product.id, sanitizeProductId(request.productoSolicitadoId)),
					);
					return Boolean(target && sameId(target.usuarioId, currentUser.id));
				}).length;
				logger.info(
					`Solicitudes de intercambio cargadas: total=${loadedRequests.length}, enviadas=${sentCount}, recibidas=${receivedCount}`,
				);
			} catch (loadError) {
				const message =
					loadError instanceof Error ? loadError.message : "No se pudieron cargar las solicitudes.";
				if (isActive) setError(message);
				logger.error("No se pudieron cargar las solicitudes de intercambio", loadError);
			} finally {
				if (isActive) setIsLoading(false);
			}
		};

		void loadRequests();
		return () => {
			isActive = false;
		};
	}, [currentUser]);

	// I09/F-11: si una solicitud referencia un producto que el catálogo no trajo, se consulta directo
	// a /productos para que la tarjeta muestre el nombre real y nunca "Producto #id".
	useEffect(() => {
		if (!isHydrated || !isAuthenticated) return;

		const missingTitleIds = new Set<string>();
		for (const request of requests) {
			for (const rawId of [request.productoSolicitadoId, request.productoOfrecidoId]) {
				const productId = sanitizeProductId(rawId);
				if (!productId) continue;
				if (!products.some((product) => sameId(product.id, productId))) missingTitleIds.add(productId);
			}
		}

		if (missingTitleIds.size === 0) return;

		let isActive = true;
		const loadMissingTitles = async () => {
			logger.info(`Resolviendo nombres de productos ausentes del catálogo: cantidad=${missingTitleIds.size}`);
			for (const productId of missingTitleIds) {
				try {
					const fallbackProduct = await Api<ProductOption>(`/productos/${encodeURIComponent(productId)}`);
					if (!isActive) return;
					setProducts((current) =>
						current.some((product) => sameId(product.id, productId))
							? current
							: [...current, fallbackProduct],
					);
					logger.info(
						`Nombre de producto de solicitud resuelto: producto=${productId}, título=${fallbackProduct.titulo}`,
					);
				} catch (titleError) {
					logger.error(
						`No se pudo resolver el nombre del producto de la solicitud: producto=${productId}`,
						titleError,
					);
				}
			}
		};

		void loadMissingTitles();
		return () => {
			isActive = false;
		};
	}, [requests, products, isAuthenticated, isHydrated]);

	if (!isHydrated || !isAuthenticated) return null;

	const productTitles = (productId: ApiId) => {
		const cleanId = sanitizeProductId(productId);
		return products.find((product) => sameId(product.id, cleanId))?.titulo ?? `Producto #${cleanId}`;
	};

	// I09: solicitudes enviadas (soy solicitante) y recibidas (soy propietario del producto solicitado).
	const visibleRequests = currentUser
		? requests.filter((request) => {
				if (selectedTab === "enviadas") return sameId(request.usuarioSolicitanteId, currentUser.id);
				if (sameId(request.usuarioSolicitanteId, currentUser.id)) return false;
				const targetProduct = products.find((product) =>
					sameId(product.id, sanitizeProductId(request.productoSolicitadoId)),
				);
				return Boolean(targetProduct && sameId(targetProduct.usuarioId, currentUser.id));
			})
		: [];

	const requestsTitle = selectedTab === "enviadas" ? "Mis solicitudes" : "Solicitudes recibidas";
	const requestsDescription =
		selectedTab === "enviadas"
			? "Solicitudes de intercambio enviadas desde tu cuenta institucional."
			: "Propuestas de intercambio que otros usuarios enviaron por tus productos.";

	const statusBadges: Record<string, { label: string; background: string; foreground: string }> = {
		[EXCHANGE_REQUEST_STATUSES.PENDIENTE]: {
			label: "Pendiente",
			background: colors.background.subtle,
			foreground: colors.text.secondary,
		},
		[EXCHANGE_REQUEST_STATUSES.ACEPTADA]: {
			label: "Aceptada",
			background: colors.background.subtle,
			foreground: colors.action.primary,
		},
		[EXCHANGE_REQUEST_STATUSES.RECHAZADA]: {
			label: "Rechazada",
			background: colors.background.subtle,
			foreground: colors.card.red.foreground,
		},
		[EXCHANGE_REQUEST_STATUSES.RETIRADA]: {
			label: "Retirada",
			background: colors.background.subtle,
			foreground: colors.text.secondary,
		},
	};

	// F-12: el propietario del producto solicitado gestiona el estado de la propuesta.
	const handleUpdateRequestStatus = async (request: ExchangeRequest, nextEstado: string) => {
		if (!currentUser || isActingRequestId !== null) return;

		setActionError(null);
		setSuccess(null);

		const targetProduct = products.find((product) =>
			sameId(product.id, sanitizeProductId(request.productoSolicitadoId)),
		);
		if (!targetProduct || !sameId(targetProduct.usuarioId, currentUser.id)) {
			setActionError("Solo el propietario del producto solicitado puede gestionar esta solicitud.");
			logger.warn(
				`Gestión de solicitud rechazada porque el usuario actual no es propietario del producto: solicitud=${request.id}`,
			);
			return;
		}

		setIsActingRequestId(request.id);
		try {
			logger.info(
				`Actualizando estado de solicitud de intercambio: solicitud=${request.id}, nuevo estado=${nextEstado}`,
			);
			const updatedRequest = await Api<ExchangeRequest>(
				`/solicitudesIntercambio/${encodeURIComponent(String(request.id))}`,
				{
					method: "PATCH",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ estado: nextEstado, actualizadoEn: new Date().toISOString() }),
				},
			);

			setRequests((current) =>
				current.map((item) =>
					sameId(item.id, updatedRequest.id ?? request.id)
						? {
								...item,
								estado: updatedRequest.estado ?? nextEstado,
								actualizadoEn: updatedRequest.actualizadoEn ?? null,
							}
						: item,
				),
			);
			setSuccess(
				nextEstado === EXCHANGE_REQUEST_STATUSES.ACEPTADA
					? `Solicitud #${request.id} aceptada. Coordina el intercambio con la otra persona.`
					: `Solicitud #${request.id} rechazada.`,
			);
			logger.info(
				`Estado de solicitud de intercambio actualizado: solicitud=${request.id}, estado=${nextEstado}`,
			);
		} catch (updateError) {
			const message = updateError instanceof Error ? updateError.message : "No se pudo actualizar la solicitud.";
			setActionError(message);
			logger.error("No se pudo actualizar el estado de la solicitud de intercambio", updateError);
		} finally {
			setIsActingRequestId(null);
		}
	};

	return (
		<ScrollView style={styles.screen} contentContainerStyle={styles.contentContainer} stickyHeaderIndices={[0]}>
			<Header />
			<View style={[styles.section, isTabletDown && styles.mobileSection]}>
				<View style={styles.container}>
					<HeaderSections size="2xl" title={requestsTitle} description={requestsDescription} />

					<Tab
						tabs={requestTabs}
						selectedId={selectedTab}
						onChange={(id) => setSelectedTab(id as RequestTabId)}
					/>

					{isLoading && (
						<Message title="Cargando solicitudes" message="Estamos consultando tus intercambios." />
					)}
					{error && !isLoading && <Message title="No se pudieron cargar las solicitudes" message={error} />}
					{actionError && <Message title="No se pudo completar la acción" message={actionError} />}
					{success && <Message title="Solicitud actualizada" message={success} />}
					{!isLoading && !error && visibleRequests.length === 0 && (
						<Message
							title={
								selectedTab === "enviadas"
									? "Aún no tienes solicitudes"
									: "Aún no tienes solicitudes recibidas"
							}
							message={
								selectedTab === "enviadas"
									? "Cuando propongas un intercambio aparecerá aquí."
									: "Cuando alguien proponga un intercambio por tus productos aparecerá aquí."
							}
						/>
					)}

					{!isLoading && !error && visibleRequests.length > 0 && (
						<View style={styles.list}>
							{visibleRequests.map((request) => {
								const badge =
									statusBadges[request.estado] ?? statusBadges[EXCHANGE_REQUEST_STATUSES.PENDIENTE];
								return (
									<View key={String(request.id)} style={styles.card}>
										<View style={styles.header}>
											<Text style={styles.title}>{`Solicitud #${request.id}`}</Text>
											<View style={[styles.badge, { backgroundColor: badge.background }]}>
												<Text style={[styles.badgeText, { color: badge.foreground }]}>
													{badge.label}
												</Text>
											</View>
										</View>

										<Text style={styles.detail}>
											{selectedTab === "enviadas"
												? `Ofreces: ${productTitles(request.productoOfrecidoId)}`
												: `Te ofrecen: ${productTitles(request.productoOfrecidoId)}`}
										</Text>
										<Text style={styles.detail}>
											{selectedTab === "enviadas"
												? `Solicitas: ${productTitles(request.productoSolicitadoId)}`
												: `Por tu producto: ${productTitles(request.productoSolicitadoId)}`}
										</Text>

										{selectedTab === "enviadas" ? (
											<Pressable
												accessibilityRole="button"
												onPress={() =>
													router.push({
														pathname: "/product/[id]",
														params: { id: sanitizeProductId(request.productoSolicitadoId) },
													})
												}
												style={styles.chatButton}
											>
												<Text style={styles.chatButtonText}>Ver producto solicitado</Text>
											</Pressable>
										) : (
											<View style={styles.actions}>
												{request.estado === EXCHANGE_REQUEST_STATUSES.PENDIENTE && (
													<>
														<ButtonRounded
															disabled={isActingRequestId !== null}
															onPress={() =>
																void handleUpdateRequestStatus(
																	request,
																	EXCHANGE_REQUEST_STATUSES.ACEPTADA,
																)
															}
														>
															Aceptar intercambio
														</ButtonRounded>
														<ButtonOutline
															disabled={isActingRequestId !== null}
															onPress={() =>
																void handleUpdateRequestStatus(
																	request,
																	EXCHANGE_REQUEST_STATUSES.RECHAZADA,
																)
															}
														>
															Rechazar
														</ButtonOutline>
													</>
												)}
												<ButtonOutline
													onPress={() =>
														router.push({
															pathname: "/product/[id]",
															params: {
																id: sanitizeProductId(request.productoOfrecidoId),
															},
														})
													}
												>
													{`Ver: ${productTitles(request.productoOfrecidoId)}`}
												</ButtonOutline>
											</View>
										)}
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
	actions: {
		width: "100%",
		flexDirection: "row",
		flexWrap: "wrap",
		gap: spacing.sm,
		marginTop: spacing.xs,
	},
});
