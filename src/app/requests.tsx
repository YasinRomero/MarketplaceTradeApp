import { Footer } from "@/components/common/Footer";
import { Header } from "@/components/common/Header";
import { HeaderSections } from "@/components/common/HeaderSections";
import { Message } from "@/components/common/Message";
import { Tab } from "@/components/common/Tab";
import { ButtonOutline } from "@/components/ui/Button";
import { Api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import { colors, radius, responsive, spacing, typography } from "@/theme";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";

interface RequestProduct {
	id: number;
	usuarioId: number;
	titulo: string;
}

interface ExchangeRequest {
	id: number;
	usuarioSolicitanteId: number;
	productoSolicitadoId: number;
	productoOfrecidoId: number;
	estado: string;
	creadoEn: string;
	productoSolicitado: RequestProduct;
	productoOfrecido: RequestProduct;
	intercambio?: { id: number; estado: string } | null;
}

type RequestTabId = "enviadas" | "recibidas";

const requestTabs: { id: RequestTabId; label: string }[] = [
	{ id: "enviadas", label: "Enviadas" },
	{ id: "recibidas", label: "Recibidas" },
];

export default function RequestsScreen() {
	const router = useRouter();
	const { width } = useWindowDimensions();
	const isTabletDown = responsive.isTabletDown(width);
	const currentUser = useAuthStore((state) => state.currentUser);
	const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
	const isHydrated = useAuthStore((state) => state.isHydrated);
	const [requests, setRequests] = useState<ExchangeRequest[]>([]);
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [selectedTab, setSelectedTab] = useState<RequestTabId>("enviadas");

	useEffect(() => {
		if (isHydrated && !isAuthenticated) router.replace("/auth");
	}, [isAuthenticated, isHydrated, router]);

	useEffect(() => {
		if (!currentUser) return;
		let isActive = true;

		const loadRequests = async () => {
			setIsLoading(true);
			setError(null);
			try {
				const response = await Api<ExchangeRequest[]>("/solicitudes");
				if (isActive) setRequests(response);
			} catch (loadError) {
				const message = loadError instanceof Error ? loadError.message : "No se pudieron cargar las solicitudes.";
				if (isActive) setError(message);
			} finally {
				if (isActive) setIsLoading(false);
			}
		};

		void loadRequests();
		return () => {
			isActive = false;
		};
	}, [currentUser]);

	if (!isHydrated || !isAuthenticated || !currentUser) return null;

	const visibleRequests = requests.filter((request) =>
		selectedTab === "enviadas"
			? request.usuarioSolicitanteId === Number(currentUser.id)
			: request.productoSolicitado.usuarioId === Number(currentUser.id),
	);

	return (
		<ScrollView style={styles.screen} contentContainerStyle={styles.contentContainer} stickyHeaderIndices={[0]}>
			<Header />
			<View style={[styles.section, isTabletDown && styles.mobileSection]}>
				<View style={styles.container}>
					<HeaderSections
						size="2xl"
						title={selectedTab === "enviadas" ? "Mis solicitudes" : "Solicitudes recibidas"}
						description={selectedTab === "enviadas" ? "Revisa las propuestas que enviaste." : "Gestiona las propuestas recibidas por tus productos."}
					/>
					<Tab tabs={requestTabs} selectedId={selectedTab} onChange={(id) => setSelectedTab(id as RequestTabId)} />
					{isLoading && <Message title="Cargando solicitudes" message="Estamos consultando tus intercambios." />}
					{error && !isLoading && <Message title="No se pudieron cargar las solicitudes" message={error} />}
					{!isLoading && !error && visibleRequests.length === 0 && (
						<Message title="Sin solicitudes" message="Cuando exista una propuesta aparecerá aquí." />
					)}
					{!isLoading && !error && visibleRequests.length > 0 && (
						<View style={styles.list}>
							{visibleRequests.map((request) => (
								<View key={request.id} style={styles.card}>
									<View style={styles.header}>
										<Text style={styles.title}>{`Solicitud #${request.id}`}</Text>
										<Text style={styles.status}>{request.estado}</Text>
									</View>
									<Text style={styles.detail}>{`Solicitado: ${request.productoSolicitado.titulo}`}</Text>
									<Text style={styles.detail}>{`Ofrecido: ${request.productoOfrecido.titulo}`}</Text>
									{request.intercambio && <Text style={styles.detail}>{`Intercambio: ${request.intercambio.estado}`}</Text>}
									<ButtonOutline onPress={() => router.push({ pathname: "/request/[id]", params: { id: String(request.id) } })}>
										Ver detalle y gestionar
									</ButtonOutline>
								</View>
							))}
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
	list: { width: "100%", flexDirection: "row", flexWrap: "wrap", gap: spacing.lg },
	card: { flexGrow: 1, flexBasis: 320, maxWidth: 390, padding: spacing.xl, gap: spacing.md, backgroundColor: colors.background.surface, borderWidth: 1, borderColor: colors.border.default, borderRadius: radius.xl },
	header: { width: "100%", flexDirection: "row", justifyContent: "space-between", gap: spacing.sm },
	title: { fontFamily: typography.family, fontSize: typography.size.md, fontWeight: typography.weight.bold, color: colors.text.primary },
	status: { fontFamily: typography.family, fontSize: typography.size.xs, fontWeight: typography.weight.semibold, color: colors.action.primary },
	detail: { fontFamily: typography.family, fontSize: typography.size.sm, color: colors.text.secondary },
});
