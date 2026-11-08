import { HeaderSections } from "@/components/common/HeaderSections";
import { Message } from "@/components/common/Message";
import { Api } from "@/lib/api";
import { colors, radius, responsive, spacing, typography } from "@/theme";
import { BarChart, LineChart } from "react-native-chart-kit/v2";
import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";

interface MetricPoint {
	periodo: string;
	total: number;
}

type PeriodMonths = 6 | 12 | 24;
type ChartKind = "barras" | "linea";

const PERIODS: PeriodMonths[] = [6, 12, 24];
const MONTH_NAMES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

const formatMonth = (periodo: string) => {
	const [year, month] = periodo.split("-");
	return `${MONTH_NAMES[Number(month) - 1] ?? month} ${year.slice(-2)}`;
};

// F-26/F-27: Visualización mensual de datos de negocio, no del estado del servidor.
function MetricSeries({
	title,
	description,
	data,
	kind,
}: {
	title: string;
	description: string;
	data: MetricPoint[];
	kind: ChartKind;
}) {
	const [cardWidth, setCardWidth] = useState(0);
	const points = useMemo(
		() => data.map((item) => ({ mes: formatMonth(item.periodo), cantidad: item.total })),
		[data],
	);
	const total = useMemo(() => data.reduce((sum, item) => sum + item.total, 0), [data]);
	const chartWidth = Math.max(250, cardWidth - spacing.xl * 2);
	const scrollable = points.length > 8;

	return (
		<View style={styles.metricCard} onLayout={(event) => setCardWidth(event.nativeEvent.layout.width)}>
			<View style={styles.metricHeader}>
				<View style={styles.metricHeading}>
					<Text style={styles.metricTitle}>{title}</Text>
					<Text style={styles.description}>{description}</Text>
				</View>
				<View style={styles.totalCard}>
					<Text style={styles.totalLabel}>Total del período</Text>
					<Text style={styles.totalValue}>{total}</Text>
				</View>
			</View>

			{data.length === 0 ? (
				<Message title="Sin períodos disponibles" message="No se recibió información de esta métrica." />
			) : cardWidth > 0 ? (
				<View style={styles.chartContainer}>
					{kind === "barras" ? (
						<BarChart
							data={points}
							xKey="mes"
							yKey="cantidad"
							width={chartWidth}
							height={280}
							barRadius={5}
							barWidthRatio={0.62}
							showValuesOnTopOfBars
							scrollable={scrollable}
							visiblePoints={Math.min(8, points.length)}
							initialIndex="end"
							interaction="tap"
							tooltip
						/>
					) : (
						<LineChart
							data={points}
							xKey="mes"
							yKey="cantidad"
							width={chartWidth}
							height={280}
							curve="monotone"
							showDots
							scrollable={scrollable}
							visiblePoints={Math.min(8, points.length)}
							initialIndex="end"
							interaction={{ mode: "tap" }}
							tooltip
						/>
					)}
				</View>
			) : null}

			<Text style={styles.axisCaption}>Eje horizontal: mes y año · Eje vertical: cantidad</Text>
			{data.length > 0 && (
				<Text style={styles.rangeCaption}>
					Período: {formatMonth(data[0].periodo)} – {formatMonth(data[data.length - 1].periodo)}
				</Text>
			)}
		</View>
	);
}

export function AdminMetricsSection() {
	const { width } = useWindowDimensions();
	const isTabletDown = responsive.isTabletDown(width);
	const [months, setMonths] = useState<PeriodMonths>(6);
	const [refreshKey, setRefreshKey] = useState(0);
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
				// F-26/F-27: Obtener ambas series de tiempo desde PostgreSQL mediante la API.
				const [publicationResponse, exchangeResponse] = await Promise.all([
					Api<MetricPoint[]>(`/metricas/publicaciones?meses=${months}`),
					Api<MetricPoint[]>(`/metricas/intercambios-finalizados?meses=${months}`),
				]);
				if (!active) return;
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
	}, [months, refreshKey]);

	return (
		<View style={[styles.section, isTabletDown && styles.mobileSection]}>
			<View style={styles.container}>
				<HeaderSections
					size="2xl"
					title="Métricas de negocio"
					description="Cantidad por mes de los dos procesos de INTIDO. Los datos provienen de las publicaciones e intercambios registrados."
				/>

				<View style={styles.filters}>
					<Text style={styles.filterLabel}>Período a consultar</Text>
					<View style={styles.filterActions}>
						{PERIODS.map((period) => (
							<Pressable
								key={period}
								accessibilityRole="button"
								accessibilityState={{ selected: period === months }}
								onPress={() => setMonths(period)}
								style={[styles.periodButton, period === months && styles.periodButtonActive]}
							>
								<Text style={[styles.periodText, period === months && styles.periodTextActive]}>
									{period} meses
								</Text>
							</Pressable>
						))}
						<Pressable accessibilityRole="button" onPress={() => setRefreshKey((value) => value + 1)} style={styles.refreshButton}>
							<Text style={styles.refreshText}>Actualizar datos</Text>
						</Pressable>
					</View>
				</View>

				{isLoading && <Message title="Cargando métricas" message="Consultando publicaciones e intercambios por mes." />}
				{error && <Message title="No se pudieron cargar las métricas" message={error} />}

				{!isLoading && !error && (
					<View style={styles.metricsGrid}>
						<MetricSeries
							title="F-26 · Publicaciones creadas por mes"
							description="Proceso 1 · Gestión de publicaciones"
							kind="barras"
							data={publications}
						/>
						<MetricSeries
							title="F-27 · Intercambios finalizados por mes"
							description="Proceso 2 · Gestión de solicitudes e intercambios"
							kind="linea"
							data={exchanges}
						/>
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
	filters: { padding: spacing.lg, gap: spacing.sm, backgroundColor: colors.background.surface, borderWidth: 1, borderColor: colors.border.default, borderRadius: radius.lg },
	filterLabel: { fontFamily: typography.family, fontSize: typography.size.sm, fontWeight: typography.weight.semibold, color: colors.text.secondary },
	filterActions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.sm },
	periodButton: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderWidth: 1, borderColor: colors.border.default, borderRadius: radius.md, backgroundColor: colors.background.surface },
	periodButtonActive: { borderColor: colors.action.primary, backgroundColor: colors.action.primary },
	periodText: { fontFamily: typography.family, fontSize: typography.size.sm, fontWeight: typography.weight.semibold, color: colors.text.primary },
	periodTextActive: { color: colors.action.primaryForeground },
	refreshButton: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderWidth: 1, borderColor: colors.border.default, borderRadius: radius.md },
	refreshText: { fontFamily: typography.family, fontSize: typography.size.sm, fontWeight: typography.weight.medium, color: colors.text.primary },
	metricsGrid: { gap: spacing.xl },
	metricCard: { padding: spacing.xl, gap: spacing.md, backgroundColor: colors.background.surface, borderWidth: 1, borderColor: colors.border.default, borderRadius: radius.xl },
	metricHeader: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: spacing.md },
	metricHeading: { flexGrow: 1, gap: spacing.xs },
	metricTitle: { fontFamily: typography.family, fontSize: typography.size.md, fontWeight: typography.weight.bold, color: colors.text.primary },
	description: { fontFamily: typography.family, fontSize: typography.size.sm, color: colors.text.secondary },
	totalCard: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radius.md, backgroundColor: colors.background.subtle, alignItems: "center", gap: spacing.xs },
	totalLabel: { fontFamily: typography.family, fontSize: typography.size.xs, color: colors.text.secondary },
	totalValue: { fontFamily: typography.family, fontSize: typography.size.xl, fontWeight: typography.weight.bold, color: colors.text.primary },
	chartContainer: { width: "100%", alignItems: "center", paddingTop: spacing.sm },
	axisCaption: { fontFamily: typography.family, fontSize: typography.size.xs, color: colors.text.secondary, textAlign: "center" },
	rangeCaption: { fontFamily: typography.family, fontSize: typography.size.xs, color: colors.text.secondary },
});
