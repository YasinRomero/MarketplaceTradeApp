import { MarketplaceSearchBar } from "@/components/common/MarketplaceSearchBar";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { Api } from "@/lib/api";
import { logger } from "@/lib/logger";
import { colors, responsive, spacing } from "@/theme";
import { useEffect, useMemo, useState } from "react";
import { ScrollView, StyleProp, StyleSheet, useWindowDimensions, View, ViewStyle } from "react-native";

interface Sede {
	id: number | string;
	nombre: string;
	estaActivo: boolean;
}

export interface MarketplaceSectionProps {
	search: string;
	onSearchChange: (value: string) => void;
	onSearch?: (value: string) => void;

	selectedSede: string;
	onSedeChange: (value: string) => void;

	style?: StyleProp<ViewStyle>;
}

export function MarketplaceSection({
	search,
	onSearchChange,
	onSearch,
	selectedSede,
	onSedeChange,
	style,
}: MarketplaceSectionProps) {
	const { width } = useWindowDimensions();
	const isTabletDown = responsive.isTabletDown(width);

	const [sedes, setSedes] = useState<Sede[]>([]);

	useEffect(() => {
		const loadSedes = async () => {
			logger.info("Loading active marketplace campuses");

			try {
				const response = await Api<Sede[]>("/sedes");
				const activeSedes = response.filter((sede) => sede.estaActivo);
				setSedes(activeSedes);
				logger.info(`Marketplace campuses loaded: ${activeSedes.length}`);
			} catch (error) {
				logger.error("Failed to load marketplace campuses", error);
			}
		};

		loadSedes();
	}, []);

	const sedeOptions = useMemo(() => ["Selecciona una sede", ...sedes.map((sede) => sede.nombre)], [sedes]);

	return (
		<View style={[styles.section, isTabletDown && styles.mobileSection, style]}>
			<View style={styles.content}>
				<Breadcrumb items={[{ label: "Inicio" }, { label: "Marketplace" }, { label: "Productos" }]} />

				<ScrollView
					horizontal={isTabletDown}
					showsHorizontalScrollIndicator={false}
					contentContainerStyle={isTabletDown ? styles.wideContent : undefined}
					style={styles.scroller}
				>
					<MarketplaceSearchBar
						searchValue={search}
						onSearchChange={onSearchChange}
						onSearchPress={() => onSearch?.(search)}
						institution={selectedSede}
						institutionOptions={sedeOptions}
						onInstitutionChange={onSedeChange}
					/>
				</ScrollView>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	section: {
		width: "100%",
		paddingVertical: spacing.xl,
		paddingHorizontal: spacing["2xl"],
		backgroundColor: colors.background.page,
	},
	mobileSection: {
		paddingHorizontal: spacing.lg,
	},
	content: {
		width: "100%",
		maxWidth: 1232,
		alignSelf: "center",
		gap: spacing.lg,
	},
	scroller: {
		width: "100%",
	},
	wideContent: {
		width: 1232,
	},
});
