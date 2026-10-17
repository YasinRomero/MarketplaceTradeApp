import { HeaderSections } from "@/components/common/HeaderSections";
import { Message } from "@/components/common/Message";
import { Api } from "@/lib/api";
import { colors, radius, responsive, spacing, typography } from "@/theme";
import { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";

interface HealthResponse {
	status: string;
	database: string;
	uptimeSeconds: number;
	memory: {
		rssMb: number;
		heapUsedMb: number;
	};
	timestamp: string;
}

interface MetricPoint {
	periodo: string;
	total: number;
}

function MetricSeries({ title, data }: { title: string; data: MetricPoint[] }) {
	const max = Math.max(1, ...data.map((item) => item.total));

	return (
		<View style={styles.metricCard}>
			<Text style={styles.metricTitle}>{title}</Text>
			<View style={styles.series}>
				{data.map((item) => (
					<View key={item.periodo} style={styles.point}>
						<View style={styles.barTrack}>
							<View style={[styles.bar, { height: `${Math.max(6, (item.total / max) * 100)}%` }]} />
						</View>
						<Text style={styles.total}>{item.total}</Text>
						<Text style={styles.period}>{item.periodo.slice(5)}</Text>
					</View>
				))}
			</View>
		</View>
	);
}

export function AdminMetricsSection() {
	const { width } = useWindowDimensions();
	const isTabletDown = responsive.isTabletDown(width);
	const [health, setHealth] = useState<HealthResponse | null>(null);
	const [publications, setPublications] = useState<MetricPoint[]>([]);
	const [exchanges, setExchanges] = useState<MetricPoint[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let active = true;

		const loadMetrics = async () => {
			setIsLoading(true);
			setError(null);

			try {
				const [healthResponse, publicationResponse, exchangeResponse] = await Promise.all([
					Api<HealthResponse>("/health"),
					Api<MetricPoint[]>("/metricas/publicaciones?meses=6"),
					Api<MetricPoint[]>("/metricas/intercambios-finalizados?meses=6"),
				]);

				if (!active) return;
				setHealth(healthResponse);
				setPublications(publicationResponse);
				setExchanges(exchangeResponse);
			} catch (loadError) {
				if (active) setError(loadError instanceof Error ? loadError.message : "No se pudieron cargar las métricas.");
			} finally {
				if (active) setIsLoading(false);
			}
		};

		void loadMetrics();
		return () => {
			active = false;
		};
	}, []);

	const uptime = useMemo(() => {
		if (!health) return "-";
		const hours = Math.floor(health.uptimeSeconds / 3600);
		const minutes = Math.floor((health.uptimeSeconds % 3600) / 60);
		return `${hours}h ${minutes}m`;
	}, [health]);

	return (
		<View style={[styles.section, isTabletDown && styles.mobileSection]}>
			<View style={styles.container}>
				<HeaderSections
					size="2xl"
					title="Monitoreo y métricas"
					description="Estado técnico del backend y evolución de los dos procesos principales del marketplace."
				/>

				{isLoading && <Message title="Cargando métricas" message="Estamos consultando el estado del sistema." />}
				{error && <Message title="No se pudieron cargar las métricas" message={error} />}

				{health && !isLoading && (
					<View style={styles.healthGrid}>
						<View style={styles.healthCard}><Text style={styles.healthLabel}>API</Text><Text style={styles.healthValue}>{health.status.toUpperCase()}</Text></View>
						<View style={styles.healthCard}><Text style={styles.healthLabel}>Base de datos</Text><Text style={styles.healthValue}>{health.database.toUpperCase()}</Text></View>
						<View style={styles.healthCard}><Text style={styles.healthLabel}>Uptime</Text><Text style={styles.healthValue}>{uptime}</Text></View>
						<View style={styles.healthCard}><Text style={styles.healthLabel}>Heap usado</Text><Text style={styles.healthValue}>{`${health.memory.heapUsedMb} MB`}</Text></View>
					</View>
				)}

				{!isLoading && !error && (
					<View style={[styles.metricsGrid, isTabletDown && styles.mobileMetricsGrid]}>
						<MetricSeries title="Publicaciones creadas por mes" data={publications} />
						<MetricSeries title="Intercambios finalizados por mes" data={exchanges} />
					</View>
				)}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	section: { width: "100%", padding: spacing["2xl"], backgroundColor: colors.background.page },
	mobileSection: { padding: spacing.lg },
	container: { width: "100%", maxWidth: 1232, alignSelf: "center", gap: spacing.xl },
	healthGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
	healthCard: { flexGrow: 1, flexBasis: 180, padding: spacing.lg, gap: spacing.xs, backgroundColor: colors.background.surface, borderWidth: 1, borderColor: colors.border.default, borderRadius: radius.lg },
	healthLabel: { fontFamily: typography.family, fontSize: typography.size.xs, color: colors.text.secondary },
	healthValue: { fontFamily: typography.family, fontSize: typography.size.lg, fontWeight: typography.weight.bold, color: colors.text.primary },
	metricsGrid: { flexDirection: "row", gap: spacing.xl, alignItems: "stretch" },
	mobileMetricsGrid: { flexDirection: "column" },
	metricCard: { flex: 1, minHeight: 330, padding: spacing.xl, gap: spacing.lg, backgroundColor: colors.background.surface, borderWidth: 1, borderColor: colors.border.default, borderRadius: radius.xl },
	metricTitle: { fontFamily: typography.family, fontSize: typography.size.md, fontWeight: typography.weight.bold, color: colors.text.primary },
	series: { flex: 1, minHeight: 220, flexDirection: "row", alignItems: "flex-end", gap: spacing.sm },
	point: { flex: 1, minWidth: 36, alignItems: "center", gap: spacing.xs },
	barTrack: { width: "70%", height: 160, justifyContent: "flex-end", backgroundColor: colors.background.subtle, borderRadius: radius.md, overflow: "hidden" },
	bar: { width: "100%", backgroundColor: colors.action.primary, borderRadius: radius.md },
	total: { fontFamily: typography.family, fontSize: typography.size.sm, fontWeight: typography.weight.semibold, color: colors.text.primary },
	period: { fontFamily: typography.family, fontSize: typography.size.xs, color: colors.text.secondary },
});
