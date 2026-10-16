import { Footer } from "@/components/common/Footer";
import { Header } from "@/components/common/Header";
import { HeaderSections } from "@/components/common/HeaderSections";
import { Message } from "@/components/common/Message";
import { ButtonOutline, ButtonRounded } from "@/components/ui/Button";
import { Api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import { colors, radius, responsive, spacing, typography } from "@/theme";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";

interface RequestProductImage {
	id: number;
	url: string;
	orden: number;
}

interface RequestProduct {
	id: number;
	usuarioId: number;
	titulo: string;
	descripcion: string;
	imagenes?: RequestProductImage[];
}

interface RequestUser {
	id: number;
	nombres: string;
	apellidos: string;
}

interface Exchange {
	id: number;
	estado: string;
	propietarioId: number;
	solicitanteId: number;
	confirmacionPropietario: boolean;
	confirmacionSolicitante: boolean;
	conversacion?: { id: number } | null;
}

interface ExchangeRequest {
	id: number;
	usuarioSolicitanteId: number;
	estado: string;
	creadoEn: string;
	usuarioSolicitante?: RequestUser;
	productoSolicitado: RequestProduct;
	productoOfrecido: RequestProduct;
	intercambio?: Exchange | null;
}

type StatusTone = "green" | "yellow" | "red" | "blue" | "purple";

const statusConfig: Record<string, { label: string; tone: StatusTone }> = {
	PENDIENTE: { label: "Pendiente", tone: "yellow" },
	ACEPTADA: { label: "Aceptada", tone: "green" },
	RECHAZADA: { label: "Rechazada", tone: "red" },
	RETIRADA: { label: "Retirada", tone: "purple" },
	ACTIVO: { label: "En coordinación", tone: "blue" },
	FINALIZADO: { label: "Finalizado", tone: "green" },
	CANCELADO: { label: "Cancelado", tone: "red" },
};

function formatDate(value: string) {
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return "Fecha no disponible";

	return date.toLocaleDateString("es-PE", {
		day: "2-digit",
		month: "long",
		year: "numeric",
	});
}

function StatusPill({ status }: { status: string }) {
	const config = statusConfig[status] ?? { label: status, tone: "blue" as StatusTone };
	const palette = colors.card[config.tone];

	return (
		<View style={[styles.statusPill, { backgroundColor: palette.background }]}>
			<View style={[styles.statusDot, { backgroundColor: palette.foreground }]} />
			<Text style={[styles.statusText, { color: palette.foreground }]}>{config.label}</Text>
		</View>
	);
}

function ProductCard({ label, product }: { label: string; product: RequestProduct }) {
	const imageUrl = product.imagenes?.[0]?.url;

	return (
		<View style={styles.productCard}>
			{imageUrl ? (
				<Image source={{ uri: imageUrl }} style={styles.productImage} contentFit="cover" transition={160} />
			) : (
				<View style={styles.productImageFallback}>
					<Text style={styles.productImageFallbackText}>Sin imagen</Text>
				</View>
			)}
			<View style={styles.productContent}>
				<Text style={styles.productLabel}>{label}</Text>
				<Text style={styles.productTitle}>{product.titulo}</Text>
				<Text style={styles.productDescription} numberOfLines={4}>{product.descripcion}</Text>
			</View>
		</View>
	);
}

export default function RequestDetailScreen() {
	const router = useRouter();
	const params = useLocalSearchParams<{ id?: string }>();
	const requestId = Array.isArray(params.id) ? params.id[0] : params.id;
	const currentUser = useAuthStore((state) => state.currentUser);
	const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
	const isHydrated = useAuthStore((state) => state.isHydrated);
	const { width } = useWindowDimensions();
	const isTabletDown = responsive.isTabletDown(width);
	const [request, setRequest] = useState<ExchangeRequest | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [isSaving, setIsSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);

	useEffect(() => {
		if (isHydrated && !isAuthenticated) router.replace("/auth");
	}, [isAuthenticated, isHydrated, router]);

	const loadRequest = useCallback(async () => {
		if (!requestId) return;
		setIsLoading(true);
		setError(null);
		try {
			setRequest(await Api<ExchangeRequest>(`/solicitudes/${encodeURIComponent(requestId)}`));
		} catch (loadError) {
			setError(loadError instanceof Error ? loadError.message : "No se pudo cargar la solicitud.");
		} finally {
			setIsLoading(false);
		}
	}, [requestId]);

	useEffect(() => {
		if (isAuthenticated) void loadRequest();
	}, [isAuthenticated, loadRequest]);

	const changeRequestStatus = async (estado: "ACEPTADA" | "RECHAZADA" | "RETIRADA") => {
		if (!request || isSaving) return;
		setIsSaving(true);
		setError(null);
		setSuccess(null);
		try {
			await Api(`/solicitudes/${request.id}/estado`, {
				method: "PATCH",
				body: JSON.stringify({ estado }),
			});
			setSuccess(`La solicitud cambió a ${estado.toLowerCase()}.`);
			await loadRequest();
		} catch (actionError) {
			setError(actionError instanceof Error ? actionError.message : "No se pudo actualizar la solicitud.");
		} finally {
			setIsSaving(false);
		}
	};

	const exchangeAction = async (action: "cancelar" | "confirmar") => {
		if (!request?.intercambio || isSaving) return;
		setIsSaving(true);
		setError(null);
		setSuccess(null);
		try {
			await Api(`/intercambios/${request.intercambio.id}/${action}`, { method: "PATCH" });
			setSuccess(action === "cancelar" ? "Intercambio cancelado." : "Confirmación registrada.");
			await loadRequest();
		} catch (actionError) {
			setError(actionError instanceof Error ? actionError.message : "No se pudo actualizar el intercambio.");
		} finally {
			setIsSaving(false);
		}
	};

	if (!isHydrated || !isAuthenticated || !currentUser) return null;

	const isRequester = request?.usuarioSolicitanteId === Number(currentUser.id);
	const isOwner = request?.productoSolicitado.usuarioId === Number(currentUser.id);
	const exchange = request?.intercambio ?? null;
	const displayStatus = exchange?.estado ?? request?.estado ?? "PENDIENTE";
	const requesterName = request?.usuarioSolicitante
		? `${request.usuarioSolicitante.nombres} ${request.usuarioSolicitante.apellidos}`.trim()
		: "Usuario solicitante";
	const alreadyConfirmed = exchange
		? (exchange.propietarioId === Number(currentUser.id) && exchange.confirmacionPropietario) ||
			(exchange.solicitanteId === Number(currentUser.id) && exchange.confirmacionSolicitante)
		: false;

	return (
		<ScrollView style={styles.screen} contentContainerStyle={styles.contentContainer} stickyHeaderIndices={[0]}>
			<Header />
			<View style={[styles.section, isTabletDown && styles.mobileSection]}>
				<View style={styles.container}>
					<ButtonOutline size="compact" style={styles.backButton} onPress={() => router.back()}>
						← Volver a solicitudes
					</ButtonOutline>

					<HeaderSections
						size="2xl"
						title={request ? `Solicitud #${request.id}` : "Detalle de solicitud"}
						description="Revisa qué productos forman parte de la propuesta y completa las acciones pendientes del intercambio."
					/>

					{isLoading && <Message title="Cargando solicitud" message="Estamos consultando la información." />}
					{error && <Message title="No se pudo completar la acción" message={error} />}
					{success && <Message title="Acción completada" message={success} />}

					{!isLoading && request && (
						<>
							<View style={styles.overviewCard}>
								<View style={[styles.overviewHeader, isTabletDown && styles.mobileHeader]}>
									<View style={styles.overviewHeaderText}>
										<Text style={styles.eyebrow}>ESTADO DE LA SOLICITUD</Text>
										<Text style={styles.overviewTitle}>
											{isRequester ? "Tu propuesta de intercambio" : `Propuesta de ${requesterName}`}
										</Text>
										<Text style={styles.overviewMeta}>Creada el {formatDate(request.creadoEn)}</Text>
									</View>
									<StatusPill status={displayStatus} />
								</View>

								<View style={[styles.productsRow, isTabletDown && styles.mobileProductsRow]}>
									<ProductCard label={isRequester ? "Producto que solicitas" : "Tu producto"} product={request.productoSolicitado} />
									<View style={styles.swapCircle}>
										<Text style={styles.swapCircleText}>⇄</Text>
									</View>
									<ProductCard label={isRequester ? "Producto que ofreces" : "Producto que ofrecen"} product={request.productoOfrecido} />
								</View>
							</View>

							{request.estado === "PENDIENTE" && (
								<View style={styles.actionCard}>
									<View style={styles.actionTextBlock}>
										<Text style={styles.sectionTitle}>{isOwner ? "Esta propuesta requiere tu respuesta" : "Esperando respuesta"}</Text>
										<Text style={styles.sectionDescription}>
											{isOwner
												? "Puedes aceptar la propuesta para habilitar la coordinación por chat o rechazarla si no deseas continuar."
												: "El propietario todavía no ha respondido. Si ya no deseas continuar, puedes retirar la solicitud."}
										</Text>
									</View>
									<View style={styles.actions}>
										{isOwner && <ButtonRounded disabled={isSaving} onPress={() => void changeRequestStatus("ACEPTADA")}>Aceptar propuesta</ButtonRounded>}
										{isOwner && <ButtonOutline disabled={isSaving} onPress={() => void changeRequestStatus("RECHAZADA")}>Rechazar</ButtonOutline>}
										{isRequester && <ButtonOutline disabled={isSaving} onPress={() => void changeRequestStatus("RETIRADA")}>Retirar solicitud</ButtonOutline>}
									</View>
								</View>
							)}

							{exchange && (
								<View style={styles.exchangeCard}>
									<View style={[styles.exchangeHeader, isTabletDown && styles.mobileHeader]}>
										<View style={styles.actionTextBlock}>
											<Text style={styles.eyebrow}>INTERCAMBIO #{exchange.id}</Text>
											<Text style={styles.sectionTitle}>Coordinación y entrega</Text>
											<Text style={styles.sectionDescription}>
												Ambas personas deben confirmar cuando la entrega se haya realizado correctamente.
											</Text>
										</View>
										<StatusPill status={exchange.estado} />
									</View>

									<View style={styles.confirmationGrid}>
										<View style={[styles.confirmationCard, exchange.confirmacionPropietario && styles.confirmationDone]}>
											<Text style={styles.confirmationIcon}>{exchange.confirmacionPropietario ? "✓" : "1"}</Text>
											<Text style={styles.confirmationTitle}>Propietario</Text>
											<Text style={styles.confirmationText}>{exchange.confirmacionPropietario ? "Entrega confirmada" : "Confirmación pendiente"}</Text>
										</View>
										<View style={[styles.confirmationCard, exchange.confirmacionSolicitante && styles.confirmationDone]}>
											<Text style={styles.confirmationIcon}>{exchange.confirmacionSolicitante ? "✓" : "2"}</Text>
											<Text style={styles.confirmationTitle}>Solicitante</Text>
											<Text style={styles.confirmationText}>{exchange.confirmacionSolicitante ? "Entrega confirmada" : "Confirmación pendiente"}</Text>
										</View>
									</View>

									{exchange.estado === "ACTIVO" && (
										<View style={styles.actions}>
											{exchange.conversacion && (
												<ButtonRounded onPress={() => router.push({ pathname: "/chat", params: { type: "solicitud", id: String(request.id) } })}>
													Abrir chat
												</ButtonRounded>
											)}
											{!alreadyConfirmed && <ButtonOutline disabled={isSaving} onPress={() => void exchangeAction("confirmar")}>Confirmar entrega</ButtonOutline>}
											<ButtonOutline disabled={isSaving} onPress={() => void exchangeAction("cancelar")}>Cancelar intercambio</ButtonOutline>
										</View>
									)}

									{exchange.estado === "FINALIZADO" && (
										<View style={styles.finalMessage}>
											<Text style={styles.finalMessageTitle}>Intercambio completado</Text>
											<Text style={styles.finalMessageText}>Las dos partes confirmaron la entrega. Este intercambio quedó finalizado.</Text>
										</View>
									)}
								</View>
							)}
						</>
					)}
				</View>
			</View>
			<Footer />
		</ScrollView>
	);
}

const styles = StyleSheet.create({
	screen: { width: "100%", flex: 1 },
	contentContainer: { flexGrow: 1 },
	section: { width: "100%", padding: spacing["2xl"], backgroundColor: colors.background.page },
	mobileSection: { padding: spacing.lg },
	container: { width: "100%", maxWidth: 980, alignSelf: "center", gap: spacing.lg },
	backButton: { alignSelf: "flex-start" },
	overviewCard: { width: "100%", padding: spacing.xl, gap: spacing.xl, backgroundColor: colors.background.surface, borderWidth: 1, borderColor: colors.border.default, borderRadius: radius.xl },
	overviewHeader: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: spacing.md },
	mobileHeader: { flexDirection: "column", alignItems: "stretch" },
	overviewHeaderText: { flex: 1, gap: spacing.xs },
	eyebrow: { fontFamily: typography.family, fontSize: typography.size.xs, fontWeight: typography.weight.bold, letterSpacing: 0.8, color: colors.text.muted },
	overviewTitle: { fontFamily: typography.family, fontSize: typography.size.lg, fontWeight: typography.weight.bold, color: colors.text.primary },
	overviewMeta: { fontFamily: typography.family, fontSize: typography.size.sm, color: colors.text.secondary },
	statusPill: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 7, paddingHorizontal: 11, borderRadius: radius.full, alignSelf: "flex-start" },
	statusDot: { width: 7, height: 7, borderRadius: radius.full },
	statusText: { fontFamily: typography.family, fontSize: typography.size.xs, fontWeight: typography.weight.bold },
	productsRow: { width: "100%", flexDirection: "row", alignItems: "center", gap: spacing.md },
	mobileProductsRow: { flexDirection: "column", alignItems: "stretch" },
	productCard: { flex: 1, width: "100%", minWidth: 0, overflow: "hidden", backgroundColor: colors.background.subtle, borderWidth: 1, borderColor: colors.border.default, borderRadius: radius.xl },
	productImage: { width: "100%", height: 190, backgroundColor: colors.background.subtle },
	productImageFallback: { width: "100%", height: 190, alignItems: "center", justifyContent: "center", backgroundColor: colors.background.subtle },
	productImageFallbackText: { fontFamily: typography.family, fontSize: typography.size.sm, color: colors.text.muted },
	productContent: { padding: spacing.lg, gap: spacing.sm },
	productLabel: { fontFamily: typography.family, fontSize: typography.size.xs, fontWeight: typography.weight.bold, textTransform: "uppercase", letterSpacing: 0.6, color: colors.action.primary },
	productTitle: { fontFamily: typography.family, fontSize: typography.size.md, fontWeight: typography.weight.bold, color: colors.text.primary },
	productDescription: { fontFamily: typography.family, fontSize: typography.size.sm, lineHeight: 20, color: colors.text.secondary },
	swapCircle: { width: 42, height: 42, alignItems: "center", justifyContent: "center", borderRadius: radius.full, backgroundColor: colors.action.primary, alignSelf: "center" },
	swapCircleText: { fontFamily: typography.family, fontSize: typography.size.lg, fontWeight: typography.weight.bold, color: colors.action.primaryForeground },
	actionCard: { width: "100%", padding: spacing.xl, gap: spacing.lg, backgroundColor: colors.background.surface, borderWidth: 1, borderColor: colors.border.default, borderRadius: radius.xl },
	actionTextBlock: { flex: 1, gap: spacing.xs },
	sectionTitle: { fontFamily: typography.family, fontSize: typography.size.md, fontWeight: typography.weight.bold, color: colors.text.primary },
	sectionDescription: { fontFamily: typography.family, fontSize: typography.size.sm, lineHeight: 20, color: colors.text.secondary },
	actions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
	exchangeCard: { width: "100%", padding: spacing.xl, gap: spacing.lg, backgroundColor: colors.background.surface, borderWidth: 1, borderColor: colors.border.default, borderRadius: radius.xl },
	exchangeHeader: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: spacing.md },
	confirmationGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
	confirmationCard: { flex: 1, flexBasis: 220, padding: spacing.lg, gap: spacing.xs, backgroundColor: colors.background.subtle, borderWidth: 1, borderColor: colors.border.default, borderRadius: radius.lg },
	confirmationDone: { backgroundColor: colors.card.green.background, borderColor: colors.card.green.foreground },
	confirmationIcon: { width: 30, height: 30, textAlign: "center", textAlignVertical: "center", borderRadius: radius.full, overflow: "hidden", backgroundColor: colors.background.surface, fontFamily: typography.family, fontSize: typography.size.sm, fontWeight: typography.weight.bold, color: colors.text.primary },
	confirmationTitle: { fontFamily: typography.family, fontSize: typography.size.sm, fontWeight: typography.weight.bold, color: colors.text.primary },
	confirmationText: { fontFamily: typography.family, fontSize: typography.size.xs, color: colors.text.secondary },
	finalMessage: { padding: spacing.lg, gap: spacing.xs, backgroundColor: colors.card.green.background, borderRadius: radius.lg },
	finalMessageTitle: { fontFamily: typography.family, fontSize: typography.size.sm, fontWeight: typography.weight.bold, color: colors.card.green.foreground },
	finalMessageText: { fontFamily: typography.family, fontSize: typography.size.sm, lineHeight: 20, color: colors.text.secondary },
});
