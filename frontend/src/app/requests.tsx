import { Footer } from "@/components/common/Footer";
import { Header } from "@/components/common/Header";
import { HeaderSections } from "@/components/common/HeaderSections";
import { Message } from "@/components/common/Message";
import { Tab } from "@/components/common/Tab";
import { ButtonOutline } from "@/components/ui/Button";
import { Api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import { colors, radius, responsive, spacing, typography } from "@/theme";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";

interface RequestProductImage {
	id: number;
	url: string;
	orden: number;
}

interface RequestProduct {
	id: number;
	usuarioId: number;
	titulo: string;
	descripcion?: string;
	imagenes?: RequestProductImage[];
}

interface RequestUser {
	id: number;
	nombres: string;
	apellidos: string;
}

interface ExchangeRequest {
	id: number;
	usuarioSolicitanteId: number;
	productoSolicitadoId: number;
	productoOfrecidoId: number;
	estado: string;
	creadoEn: string;
	usuarioSolicitante?: RequestUser;
	productoSolicitado: RequestProduct;
	productoOfrecido: RequestProduct;
	intercambio?: { id: number; estado: string } | null;
}

type RequestTabId = "enviadas" | "recibidas";
type StatusTone = "green" | "yellow" | "red" | "blue" | "purple";

const requestTabs: { id: RequestTabId; label: string }[] = [
	{ id: "enviadas", label: "Enviadas" },
	{ id: "recibidas", label: "Recibidas" },
];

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
		month: "short",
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

function ProductPreview({ label, product }: { label: string; product: RequestProduct }) {
	const imageUrl = product.imagenes?.[0]?.url;

	return (
		<View style={styles.productPreview}>
			{imageUrl ? (
				<Image source={{ uri: imageUrl }} style={styles.productImage} contentFit="cover" transition={160} />
			) : (
				<View style={styles.imagePlaceholder}>
					<Text style={styles.imagePlaceholderText}>Sin foto</Text>
				</View>
			)}
			<View style={styles.productTextBlock}>
				<Text style={styles.productLabel}>{label}</Text>
				<Text style={styles.productTitle} numberOfLines={2}>
					{product.titulo}
				</Text>
			</View>
		</View>
	);
}

export default function RequestsScreen() {
	const router = useRouter();
	const { width } = useWindowDimensions();
	const isTabletDown = responsive.isTabletDown(width);
	const currentUser = useAuthStore((state) => state.currentUser);
	const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
	const isHydrated = useAuthStore((state) => state.isHydrated);
	const [requests, setRequests] = useState<ExchangeRequest[]>([]);
	const [isLoading, setIsLoading] = useState(false);
	const [isRefreshing, setIsRefreshing] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [selectedTab, setSelectedTab] = useState<RequestTabId>("enviadas");

	useEffect(() => {
		if (isHydrated && !isAuthenticated) router.replace("/auth");
	}, [isAuthenticated, isHydrated, router]);

	const loadRequests = useCallback(
		async (refresh = false) => {
			if (!currentUser) return;
			refresh ? setIsRefreshing(true) : setIsLoading(true);
			setError(null);

			try {
				setRequests(await Api<ExchangeRequest[]>("/solicitudes"));
			} catch (loadError) {
				setError(loadError instanceof Error ? loadError.message : "No se pudieron cargar las solicitudes.");
			} finally {
				refresh ? setIsRefreshing(false) : setIsLoading(false);
			}
		},
		[currentUser],
	);

	useEffect(() => {
		void loadRequests();
	}, [loadRequests]);

	const visibleRequests = useMemo(() => {
		if (!currentUser) return [];
		return requests.filter((request) =>
			selectedTab === "enviadas"
				? request.usuarioSolicitanteId === Number(currentUser.id)
				: request.productoSolicitado.usuarioId === Number(currentUser.id),
		);
	}, [currentUser, requests, selectedTab]);

	const summary = useMemo(() => {
		const pending = visibleRequests.filter((request) => request.estado === "PENDIENTE").length;
		const active = visibleRequests.filter((request) => request.intercambio?.estado === "ACTIVO").length;
		const completed = visibleRequests.filter((request) => request.intercambio?.estado === "FINALIZADO").length;
		return { pending, active, completed };
	}, [visibleRequests]);

	if (!isHydrated || !isAuthenticated || !currentUser) return null;

	return (
		<ScrollView
			style={styles.screen}
			contentContainerStyle={styles.contentContainer}
			stickyHeaderIndices={[0]}
			refreshControl={
				<RefreshControl
					refreshing={isRefreshing}
					onRefresh={() => void loadRequests(true)}
					tintColor={colors.action.primary}
				/>
			}
		>
			<Header />
			<View style={[styles.section, isTabletDown && styles.mobileSection]}>
				<View style={styles.container}>
					<HeaderSections
						size="2xl"
						title="Solicitudes de intercambio"
						description="Revisa tus propuestas, responde solicitudes recibidas y continúa los intercambios activos."
					/>

					<Tab
						tabs={requestTabs}
						selectedId={selectedTab}
						onChange={(id) => setSelectedTab(id as RequestTabId)}
					/>

					<View style={styles.summaryRow}>
						<View style={styles.summaryCard}>
							<Text style={styles.summaryNumber}>{summary.pending}</Text>
							<Text style={styles.summaryLabel}>Pendientes</Text>
						</View>
						<View style={styles.summaryCard}>
							<Text style={styles.summaryNumber}>{summary.active}</Text>
							<Text style={styles.summaryLabel}>En coordinación</Text>
						</View>
						<View style={styles.summaryCard}>
							<Text style={styles.summaryNumber}>{summary.completed}</Text>
							<Text style={styles.summaryLabel}>Finalizados</Text>
						</View>
					</View>

					{isLoading && (
						<Message title="Cargando solicitudes" message="Estamos consultando tus intercambios." />
					)}
					{error && !isLoading && <Message title="No se pudieron cargar las solicitudes" message={error} />}
					{!isLoading && !error && visibleRequests.length === 0 && (
						<Message
							title={
								selectedTab === "enviadas"
									? "Aún no enviaste solicitudes"
									: "Aún no recibiste solicitudes"
							}
							message={
								selectedTab === "enviadas"
									? "Explora el marketplace y propón un intercambio cuando encuentres un producto que te interese."
									: "Las propuestas que otros usuarios hagan por tus productos aparecerán aquí."
							}
						/>
					)}

					{!isLoading && !error && visibleRequests.length > 0 && (
						<View style={styles.list}>
							{visibleRequests.map((request) => {
								const displayStatus = request.intercambio?.estado ?? request.estado;
								const requesterName = request.usuarioSolicitante
									? `${request.usuarioSolicitante.nombres} ${request.usuarioSolicitante.apellidos}`.trim()
									: "Otro usuario";

								return (
									<View key={request.id} style={[styles.card, isTabletDown && styles.mobileCard]}>
										<View style={styles.cardHeader}>
											<View style={styles.cardHeaderText}>
												<Text style={styles.requestNumber}>Solicitud #{request.id}</Text>
												<Text style={styles.requestMeta}>
													{selectedTab === "recibidas"
														? `Propuesta de ${requesterName}`
														: "Propuesta enviada por ti"}{" "}
													· {formatDate(request.creadoEn)}
												</Text>
											</View>
											<StatusPill status={displayStatus} />
										</View>

										<View style={[styles.exchangeFlow, isTabletDown && styles.mobileExchangeFlow]}>
											<ProductPreview label="Quieren" product={request.productoSolicitado} />
											<View style={styles.swapIcon}>
												<Text style={styles.swapIconText}>⇄</Text>
											</View>
											<ProductPreview label="Ofrecen" product={request.productoOfrecido} />
										</View>

										<View style={[styles.cardFooter, isTabletDown && styles.mobileCardFooter]}>
											<Text style={styles.footerHint}>
												{request.estado === "PENDIENTE"
													? selectedTab === "recibidas"
														? "Tienes una propuesta pendiente de respuesta."
														: "Esperando respuesta del propietario."
													: request.intercambio?.estado === "ACTIVO"
														? "Ya pueden coordinar por chat y confirmar el intercambio."
														: "Consulta el detalle para revisar el estado final."}
											</Text>
											<ButtonOutline
												size="compact"
												onPress={() =>
													router.push({
														pathname: "/request/[id]",
														params: { id: String(request.id) },
													})
												}
											>
												Ver detalle
											</ButtonOutline>
										</View>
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
	screen: { width: "100%", flex: 1 },
	contentContainer: { flexGrow: 1 },
	section: { width: "100%", padding: spacing["2xl"], backgroundColor: colors.background.page },
	mobileSection: { padding: spacing.lg },
	container: { width: "100%", maxWidth: 1232, alignSelf: "center", gap: spacing.lg },
	summaryRow: { width: "100%", flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
	summaryCard: {
		flexGrow: 1,
		flexBasis: 150,
		minWidth: 130,
		paddingVertical: spacing.lg,
		paddingHorizontal: spacing.xl,
		backgroundColor: colors.background.surface,
		borderWidth: 1,
		borderColor: colors.border.default,
		borderRadius: radius.xl,
	},
	summaryNumber: {
		fontFamily: typography.family,
		fontSize: typography.size.xl,
		fontWeight: typography.weight.bold,
		color: colors.text.primary,
	},
	summaryLabel: {
		marginTop: spacing.xs,
		fontFamily: typography.family,
		fontSize: typography.size.sm,
		color: colors.text.secondary,
	},
	list: { width: "100%", flexDirection: "row", flexWrap: "wrap", alignItems: "stretch", gap: spacing.lg },
	card: {
		flexGrow: 1,
		flexBasis: 520,
		maxWidth: 596,
		padding: spacing.xl,
		gap: spacing.lg,
		backgroundColor: colors.background.surface,
		borderWidth: 1,
		borderColor: colors.border.default,
		borderRadius: radius.xl,
	},
	mobileCard: { maxWidth: "100%", padding: spacing.lg },
	cardHeader: {
		width: "100%",
		flexDirection: "row",
		alignItems: "flex-start",
		justifyContent: "space-between",
		gap: spacing.md,
	},
	cardHeaderText: { flex: 1, gap: spacing.xs },
	requestNumber: {
		fontFamily: typography.family,
		fontSize: typography.size.md,
		fontWeight: typography.weight.bold,
		color: colors.text.primary,
	},
	requestMeta: { fontFamily: typography.family, fontSize: typography.size.xs, color: colors.text.muted },
	statusPill: {
		flexDirection: "row",
		alignItems: "center",
		gap: 6,
		paddingVertical: 6,
		paddingHorizontal: 10,
		borderRadius: radius.full,
	},
	statusDot: { width: 7, height: 7, borderRadius: radius.full },
	statusText: { fontFamily: typography.family, fontSize: typography.size.xs, fontWeight: typography.weight.bold },
	exchangeFlow: { width: "100%", flexDirection: "row", alignItems: "center", gap: spacing.sm },
	mobileExchangeFlow: { flexDirection: "column", alignItems: "stretch" },
	productPreview: {
		flex: 1,
		width: "100%",
		minWidth: 0,
		overflow: "hidden",
		backgroundColor: colors.background.subtle,
		borderRadius: radius.lg,
		borderWidth: 1,
		borderColor: colors.border.default,
	},
	productImage: { width: "100%", height: 116, backgroundColor: colors.background.subtle },
	imagePlaceholder: {
		width: "100%",
		height: 116,
		alignItems: "center",
		justifyContent: "center",
		backgroundColor: colors.background.subtle,
	},
	imagePlaceholderText: { fontFamily: typography.family, fontSize: typography.size.xs, color: colors.text.muted },
	productTextBlock: { padding: spacing.md, gap: spacing.xs },
	productLabel: {
		fontFamily: typography.family,
		fontSize: typography.size.xs,
		fontWeight: typography.weight.semibold,
		color: colors.text.muted,
		textTransform: "uppercase",
		letterSpacing: 0.6,
	},
	productTitle: {
		fontFamily: typography.family,
		fontSize: typography.size.sm,
		fontWeight: typography.weight.bold,
		color: colors.text.primary,
		minHeight: 38,
	},
	swapIcon: {
		width: 34,
		height: 34,
		alignItems: "center",
		justifyContent: "center",
		borderRadius: radius.full,
		backgroundColor: colors.action.primary,
	},
	swapIconText: {
		fontFamily: typography.family,
		fontSize: typography.size.md,
		fontWeight: typography.weight.bold,
		color: colors.action.primaryForeground,
	},
	cardFooter: {
		width: "100%",
		paddingTop: spacing.md,
		borderTopWidth: 1,
		borderTopColor: colors.border.default,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		gap: spacing.md,
	},
	mobileCardFooter: { alignItems: "stretch", flexDirection: "column" },
	footerHint: {
		flex: 1,
		fontFamily: typography.family,
		fontSize: typography.size.xs,
		lineHeight: 18,
		color: colors.text.secondary,
	},
});
