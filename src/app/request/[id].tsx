import { Footer } from "@/components/common/Footer";
import { Header } from "@/components/common/Header";
import { HeaderSections } from "@/components/common/HeaderSections";
import { Message } from "@/components/common/Message";
import { ButtonOutline, ButtonRounded } from "@/components/ui/Button";
import { Api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import { colors, radius, responsive, spacing, typography } from "@/theme";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";

interface RequestProduct {
	id: number;
	usuarioId: number;
	titulo: string;
	descripcion: string;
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
	productoSolicitado: RequestProduct;
	productoOfrecido: RequestProduct;
	intercambio?: Exchange | null;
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
	const alreadyConfirmed = exchange
		? (exchange.propietarioId === Number(currentUser.id) && exchange.confirmacionPropietario) ||
			(exchange.solicitanteId === Number(currentUser.id) && exchange.confirmacionSolicitante)
		: false;

	return (
		<ScrollView style={styles.screen} contentContainerStyle={styles.contentContainer} stickyHeaderIndices={[0]}>
			<Header />
			<View style={[styles.section, isTabletDown && styles.mobileSection]}>
				<View style={styles.container}>
					<HeaderSections size="2xl" title={request ? `Solicitud #${request.id}` : "Detalle de solicitud"} description="Gestiona el estado del intercambio y coordina con la otra persona." />
					{isLoading && <Message title="Cargando solicitud" message="Estamos consultando la información." />}
					{error && <Message title="No se pudo completar la acción" message={error} />}
					{success && <Message title="Acción completada" message={success} />}
					{!isLoading && request && (
						<View style={styles.card}>
							<View style={styles.headerRow}>
								<Text style={styles.title}>{request.estado}</Text>
								<Text style={styles.meta}>{new Date(request.creadoEn).toLocaleDateString()}</Text>
							</View>
							<View style={styles.productBox}>
								<Text style={styles.label}>Producto solicitado</Text>
								<Text style={styles.productTitle}>{request.productoSolicitado.titulo}</Text>
								<Text style={styles.meta}>{request.productoSolicitado.descripcion}</Text>
							</View>
							<View style={styles.productBox}>
								<Text style={styles.label}>Producto ofrecido</Text>
								<Text style={styles.productTitle}>{request.productoOfrecido.titulo}</Text>
								<Text style={styles.meta}>{request.productoOfrecido.descripcion}</Text>
							</View>

							{request.estado === "PENDIENTE" && (
								<View style={styles.actions}>
									{isOwner && <ButtonRounded disabled={isSaving} onPress={() => void changeRequestStatus("ACEPTADA")}>Aceptar</ButtonRounded>}
									{isOwner && <ButtonOutline disabled={isSaving} onPress={() => void changeRequestStatus("RECHAZADA")}>Rechazar</ButtonOutline>}
									{isRequester && <ButtonOutline disabled={isSaving} onPress={() => void changeRequestStatus("RETIRADA")}>Retirar solicitud</ButtonOutline>}
								</View>
							)}

							{exchange && (
								<View style={styles.exchangeBox}>
									<Text style={styles.productTitle}>{`Intercambio #${exchange.id} · ${exchange.estado}`}</Text>
									<Text style={styles.meta}>{`Propietario confirmado: ${exchange.confirmacionPropietario ? "Sí" : "No"}`}</Text>
									<Text style={styles.meta}>{`Solicitante confirmado: ${exchange.confirmacionSolicitante ? "Sí" : "No"}`}</Text>
									<View style={styles.actions}>
										{exchange.estado === "ACTIVO" && exchange.conversacion && (
											<ButtonRounded onPress={() => router.push({ pathname: "/chat", params: { type: "solicitud", id: String(request.id) } })}>Abrir chat</ButtonRounded>
										)}
										{exchange.estado === "ACTIVO" && !alreadyConfirmed && <ButtonOutline disabled={isSaving} onPress={() => void exchangeAction("confirmar")}>Confirmar intercambio</ButtonOutline>}
										{exchange.estado === "ACTIVO" && <ButtonOutline disabled={isSaving} onPress={() => void exchangeAction("cancelar")}>Cancelar intercambio</ButtonOutline>}
									</View>
								</View>
							)}
						</View>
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
	container: { width: "100%", maxWidth: 900, alignSelf: "center", gap: spacing.lg },
	card: { width: "100%", padding: spacing.xl, gap: spacing.lg, backgroundColor: colors.background.surface, borderWidth: 1, borderColor: colors.border.default, borderRadius: radius.xl },
	headerRow: { flexDirection: "row", justifyContent: "space-between", gap: spacing.md },
	title: { fontFamily: typography.family, fontSize: typography.size.lg, fontWeight: typography.weight.bold, color: colors.action.primary },
	productBox: { gap: spacing.xs, padding: spacing.md, backgroundColor: colors.background.subtle, borderRadius: radius.lg },
	exchangeBox: { gap: spacing.sm, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border.default },
	label: { fontFamily: typography.family, fontSize: typography.size.xs, fontWeight: typography.weight.semibold, color: colors.text.secondary },
	productTitle: { fontFamily: typography.family, fontSize: typography.size.md, fontWeight: typography.weight.bold, color: colors.text.primary },
	meta: { fontFamily: typography.family, fontSize: typography.size.sm, color: colors.text.secondary },
	actions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
});
