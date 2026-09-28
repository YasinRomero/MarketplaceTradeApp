import { Footer } from "@/components/common/Footer";
import { Header } from "@/components/common/Header";
import { Message } from "@/components/common/Message";
import { ButtonOutline, ButtonRounded } from "@/components/ui/Button";
import { Api } from "@/lib/api";
import { EXCHANGE_ACTIONS, EXCHANGE_REQUEST_STATUSES, EXCHANGE_STATUSES, PRODUCT_STATUSES } from "@/lib/constants";
import { logger } from "@/lib/logger";
import { ExchangeRequestSchema, ExchangeSchema, ExchangeType } from "@/schemas/exchange.schema";
import { ApiId, ProductType } from "@/schemas/product.schema";
import { useAuthStore } from "@/stores/auth.store";
import { colors, radius, spacing, typography } from "@/theme";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

type Request = ReturnType<typeof ExchangeRequestSchema.parse>;

const sameId = (first: ApiId | undefined, second: ApiId | undefined) => String(first) === String(second);

export default function RequestDetailRoute() {
	const params = useLocalSearchParams<{ id?: string }>();
	const id = Array.isArray(params.id) ? params.id[0] : params.id;
	const router = useRouter();
	const currentUser = useAuthStore((state) => state.currentUser);
	const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
	const isHydrated = useAuthStore((state) => state.isHydrated);
	const [request, setRequest] = useState<Request | null>(null);
	const [products, setProducts] = useState<ProductType[]>([]);
	const [exchange, setExchange] = useState<ExchangeType | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [isActing, setIsActing] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);

	useEffect(() => {
		if (isHydrated && !isAuthenticated) router.replace("/auth");
	}, [isAuthenticated, isHydrated, router]);

	useEffect(() => {
		if (!id || !currentUser) return;
		let isActive = true;
		const loadDetail = async () => {
			setIsLoading(true);
			setError(null);
			try {
				const [loadedRequest, loadedProducts, loadedExchanges] = await Promise.all([
					Api<unknown>(`/solicitudesIntercambio/${encodeURIComponent(id)}`),
					Api<ProductType[]>("/productos"),
					Api<ExchangeType[]>(`/intercambios?solicitudIntercambioId=${encodeURIComponent(id)}`),
				]);
				const parsedRequest = ExchangeRequestSchema.parse(loadedRequest);
				const parsedExchange = loadedExchanges[0] ? ExchangeSchema.parse(loadedExchanges[0]) : null;
				if (isActive) {
					setRequest(parsedRequest);
					setProducts(loadedProducts);
					setExchange(parsedExchange);
				}
			} catch (loadError) {
				const message = loadError instanceof Error ? loadError.message : "No se pudo cargar la solicitud.";
				if (isActive) setError(message);
				logger.error("No se pudo cargar el detalle de la solicitud", loadError);
			} finally {
				if (isActive) setIsLoading(false);
			}
		};

		loadDetail();

		return () => {
			isActive = false;
		};
	}, [currentUser, id]);

	if (!isHydrated || !isAuthenticated) return null;
	if (!id?.trim()) return <Redirect href="/requests" />;

	const requestedProduct = request
		? products.find((product) => sameId(product.id, request.productoSolicitadoId))
		: undefined;
	const offeredProduct = request
		? products.find((product) => sameId(product.id, request.productoOfrecidoId))
		: undefined;
	const isRequester = Boolean(currentUser && request && sameId(currentUser.id, request.usuarioSolicitanteId));
	const isOwner = Boolean(currentUser && requestedProduct && sameId(currentUser.id, requestedProduct.usuarioId));

	const patchExchange = async (changes: Partial<ExchangeType>) => {
		if (!exchange) return null;
		const updated = await Api<ExchangeType>(`/intercambios/${encodeURIComponent(String(exchange.id))}`, {
			method: "PATCH",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(changes),
		});
		setExchange(updated);
		return updated;
	};

	const handleAction = async (action: (typeof EXCHANGE_ACTIONS)[keyof typeof EXCHANGE_ACTIONS]) => {
		if (!request || !currentUser || isActing) return;

		setError(null);
		setSuccess(null);
		setIsActing(true);

		try {
			const now = new Date().toISOString();

			if (action === EXCHANGE_ACTIONS.WITDRAW) {
				if (!isRequester || request.estado !== EXCHANGE_REQUEST_STATUSES.PENDIENTE)
					throw new Error("Solo el solicitante puede retirar una solicitud pendiente.");
				const updated = await Api<Request>(`/solicitudesIntercambio/${request.id}`, {
					method: "PATCH",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ estado: EXCHANGE_REQUEST_STATUSES.RETIRADA, actualizadoEn: now }),
				});
				setRequest(updated);
				setSuccess("Solicitud retirada.");
			}

			if (action === EXCHANGE_ACTIONS.REJECT) {
				if (!isOwner || request.estado !== EXCHANGE_REQUEST_STATUSES.PENDIENTE)
					throw new Error("Solo el propietario puede rechazar una solicitud pendiente.");
				const updated = await Api<Request>(`/solicitudesIntercambio/${request.id}`, {
					method: "PATCH",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ estado: EXCHANGE_REQUEST_STATUSES.RECHAZADA, actualizadoEn: now }),
				});
				setRequest(updated);
				setSuccess("Solicitud rechazada.");
			}

			if (action === EXCHANGE_ACTIONS.ACCEPT) {
				if (
					!isOwner ||
					!requestedProduct ||
					!offeredProduct ||
					request.estado !== EXCHANGE_REQUEST_STATUSES.PENDIENTE
				)
					throw new Error("Solo el propietario puede aceptar una solicitud pendiente.");
				const updatedRequest = await Api<Request>(`/solicitudesIntercambio/${request.id}`, {
					method: "PATCH",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ estado: EXCHANGE_REQUEST_STATUSES.ACEPTADA, actualizadoEn: now }),
				});
				const createdExchange = await Api<ExchangeType>("/intercambios", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						solicitudIntercambioId: request.id,
						propietarioId: requestedProduct.usuarioId,
						solicitanteId: request.usuarioSolicitanteId,
						sedePropietarioId: requestedProduct.sedeId,
						sedeSolicitanteId: offeredProduct.sedeId,
						estado: EXCHANGE_STATUSES.ACTIVO,
						confirmacionPropietario: false,
						confirmacionSolicitante: false,
						confirmadoPropietarioEn: null,
						confirmadoSolicitanteEn: null,
						finalizadoEn: null,
						canceladoEn: null,
						creadoEn: now,
					}),
				});
				setRequest(updatedRequest);
				setExchange(createdExchange);
				setSuccess("Solicitud aceptada e intercambio activo creado.");
			}

			if (action === EXCHANGE_ACTIONS.CANCEL) {
				if (!exchange || exchange.estado !== EXCHANGE_STATUSES.ACTIVO || (!isOwner && !isRequester))
					throw new Error("Solo los participantes pueden cancelar un intercambio activo.");
				await patchExchange({ estado: EXCHANGE_STATUSES.CANCELADO, canceladoEn: now });
				setSuccess("Intercambio cancelado.");
			}

			if (action === EXCHANGE_ACTIONS.OWNER_CONFIRM) {
				if (
					!exchange ||
					!isOwner ||
					exchange.estado !== EXCHANGE_STATUSES.ACTIVO ||
					exchange.confirmacionPropietario
				)
					throw new Error("El propietario no puede confirmar este intercambio.");
				await patchExchange({ confirmacionPropietario: true, confirmadoPropietarioEn: now });
				setSuccess("Intercambio marcado como realizado. Falta la confirmación del solicitante.");
			}

			if (action === EXCHANGE_ACTIONS.REQUESTER_CONFIRM) {
				if (
					!exchange ||
					!isRequester ||
					exchange.estado !== EXCHANGE_STATUSES.ACTIVO ||
					!exchange.confirmacionPropietario ||
					exchange.confirmacionSolicitante
				)
					throw new Error("El solicitante solo puede confirmar después del propietario.");

				await Promise.all([
					Api(`/productos/${encodeURIComponent(String(requestedProduct?.id))}`, {
						method: "PATCH",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({
							estado: PRODUCT_STATUSES.INTERCAMBIADO,
							estaVisible: false,
							actualizadoEn: now,
						}),
					}),
					Api(`/productos/${encodeURIComponent(String(offeredProduct?.id))}`, {
						method: "PATCH",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({
							estado: PRODUCT_STATUSES.INTERCAMBIADO,
							estaVisible: false,
							actualizadoEn: now,
						}),
					}),
				]);
				await patchExchange({
					confirmacionSolicitante: true,
					confirmadoSolicitanteEn: now,
					estado: EXCHANGE_STATUSES.FINALIZADO,
					finalizadoEn: now,
				});

				setSuccess("Intercambio finalizado y productos marcados como intercambiados.");
			}
		} catch (actionError) {
			const message = actionError instanceof Error ? actionError.message : "No se pudo completar la acción.";
			setError(message);
			logger.error("No se pudo completar la acción del detalle de intercambio", actionError);
		} finally {
			setIsActing(false);
		}
	};

	return (
		<ScrollView style={styles.screen} contentContainerStyle={styles.contentContainer} stickyHeaderIndices={[0]}>
			<Header />
			<View style={styles.section}>
				<View style={styles.container}>
					{isLoading && (
						<Message title="Cargando solicitud" message="Estamos consultando el detalle del intercambio." />
					)}
					{error && <Message title="No se pudo completar la acción" message={error} />}
					{success && <Message title="Acción completada" message={success} />}
					{!isLoading && request && (
						<View style={styles.card}>
							<Text style={styles.title}>{`Solicitud #${request.id}`}</Text>
							<Text style={styles.detail}>{`Estado de solicitud: ${request.estado}`}</Text>
							<Text
								style={styles.detail}
							>{`Solicitas: ${requestedProduct?.titulo ?? `Producto #${request.productoSolicitadoId}`}`}</Text>
							<Text
								style={styles.detail}
							>{`Ofreces: ${offeredProduct?.titulo ?? `Producto #${request.productoOfrecidoId}`}`}</Text>
							{exchange && (
								<Text style={styles.detail}>{`Estado del intercambio: ${exchange.estado}`}</Text>
							)}
							<View style={styles.actions}>
								{isRequester && request.estado === EXCHANGE_REQUEST_STATUSES.PENDIENTE && (
									<ButtonOutline
										disabled={isActing}
										onPress={() => void handleAction(EXCHANGE_ACTIONS.WITDRAW)}
									>
										Retirar solicitud
									</ButtonOutline>
								)}
								{isOwner && request.estado === EXCHANGE_REQUEST_STATUSES.PENDIENTE && (
									<ButtonRounded
										disabled={isActing}
										onPress={() => void handleAction(EXCHANGE_ACTIONS.ACCEPT)}
									>
										Aceptar intercambio
									</ButtonRounded>
								)}
								{isOwner && request.estado === EXCHANGE_REQUEST_STATUSES.PENDIENTE && (
									<ButtonOutline
										disabled={isActing}
										onPress={() => void handleAction(EXCHANGE_ACTIONS.REJECT)}
									>
										Rechazar
									</ButtonOutline>
								)}
								{exchange?.estado === EXCHANGE_STATUSES.ACTIVO && (isOwner || isRequester) && (
									<ButtonOutline
										disabled={isActing}
										onPress={() => void handleAction(EXCHANGE_ACTIONS.CANCEL)}
									>
										Cancelar intercambio
									</ButtonOutline>
								)}
								{exchange?.estado === EXCHANGE_STATUSES.ACTIVO &&
									isOwner &&
									!exchange.confirmacionPropietario && (
										<ButtonRounded
											disabled={isActing}
											onPress={() => void handleAction(EXCHANGE_ACTIONS.OWNER_CONFIRM)}
										>
											El intercambio fue realizado
										</ButtonRounded>
									)}
								{exchange?.estado === EXCHANGE_STATUSES.ACTIVO &&
									isRequester &&
									exchange.confirmacionPropietario &&
									!exchange.confirmacionSolicitante && (
										<ButtonRounded
											disabled={isActing}
											onPress={() => void handleAction(EXCHANGE_ACTIONS.REQUESTER_CONFIRM)}
										>
											Confirmar intercambio
										</ButtonRounded>
									)}
							</View>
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

	container: {
		width: "100%",
		maxWidth: 1232,
		alignSelf: "center",
	},

	card: {
		width: "100%",
		padding: spacing.xl,
		gap: spacing.md,
		backgroundColor: colors.background.surface,
		borderWidth: 1,
		borderColor: colors.border.default,
		borderRadius: radius.xl,
	},

	title: {
		fontFamily: typography.family,
		fontSize: typography.size.lg,
		fontWeight: typography.weight.bold,
		color: colors.text.primary,
	},

	detail: {
		fontFamily: typography.family,
		fontSize: typography.size.md,
		color: colors.text.secondary,
	},

	actions: {
		width: "100%",
		gap: spacing.sm,
		marginTop: spacing.md,
	},
});
