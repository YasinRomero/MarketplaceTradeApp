import { KeyboardArrowDown, Search } from "@/components/icons";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { Button } from "@/components/ui/Button";
import { InputIcon } from "@/components/ui/Input";
import { InputSelect } from "@/components/ui/InputSelect";
import { useFilters } from "@/hooks/useFilters";
import { DEFAULT_CATEGORY } from "@/lib/constants";
import { colors, radius, responsive, spacing, typography } from "@/theme";
import { StyleSheet, useWindowDimensions, View } from "react-native";

interface MarketplaceSectionProps {
	onSearchClick: () => void;
}

export function MarketplaceSection({ onSearchClick }: MarketplaceSectionProps) {
	const { width } = useWindowDimensions();
	const isTabletDown = responsive.isTabletDown(width);
	const {
		filters,
		selectedCampusName,
		selectedCategoryName,
		campusOptions,
		categoryOptions,
		setSearch,
		setCampus,
		setCategory,
	} = useFilters();

	return (
		<View style={[styles.section, isTabletDown && styles.mobileSection]}>
			<View style={styles.content}>
				<Breadcrumb
					items={[
						{ label: "Inicio" },
						{ label: "Marketplace" },
						{ label: selectedCategoryName === DEFAULT_CATEGORY ? "Productos" : selectedCategoryName },
					]}
				/>

				<View style={styles.searchWrapper}>
					<View style={[styles.searchContainer, isTabletDown && styles.mobileSearchContainer]}>
						<InputIcon
							value={filters.search}
							placeholder="¿Qué estás buscando?"
							onChangeText={(search) => setSearch(search)}
							onSubmitEditing={onSearchClick}
							returnKeyType="search"
							variant="normal"
							icon={<Search size={24} color={colors.text.secondary} />}
							containerStyle={[styles.searchInput, isTabletDown && styles.mobileSearchInput]}
							inputStyle={styles.searchText}
						/>

						<View style={[styles.divider, isTabletDown && styles.mobileDivider]} />

						<InputSelect
							value={selectedCampusName}
							options={campusOptions}
							rightIcon={<KeyboardArrowDown size={24} color={colors.text.secondary} />}
							iconPosition="right"
							variant="plain"
							onChange={setCampus}
							containerStyle={[styles.campusSelect, isTabletDown && styles.mobileSelect]}
							textStyle={styles.selectText}
						/>

						<View style={[styles.divider, isTabletDown && styles.mobileDivider]} />

						<InputSelect
							value={selectedCategoryName}
							options={categoryOptions}
							rightIcon={<KeyboardArrowDown size={24} color={colors.text.secondary} />}
							iconPosition="right"
							variant="plain"
							onChange={setCategory}
							containerStyle={[styles.categorySelect, isTabletDown && styles.mobileSelect]}
							textStyle={styles.selectText}
						/>

						<Button
							size="large"
							icon={<Search size={16} color={colors.action.primaryForeground} />}
							onPress={onSearchClick}
							style={isTabletDown ? styles.mobileSearchButton : undefined}
						>
							Buscar
						</Button>
					</View>
				</View>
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
		paddingHorizontal: spacing.md,
	},
	content: {
		width: "100%",
		maxWidth: 1232,
		alignSelf: "center",
		gap: spacing.lg,
	},
	searchWrapper: {
		width: "100%",
		minWidth: 0,
	},
	searchContainer: {
		width: "100%",
		maxWidth: 1232,
		height: 62,
		flexDirection: "row",
		alignItems: "center",
		gap: spacing.sm,
		padding: spacing.sm,
		backgroundColor: colors.background.surface,
		borderRadius: radius.xl,
	},
	mobileSearchContainer: {
		width: "100%",
		maxWidth: "100%",
		minWidth: 0,
		height: "auto",
		flexDirection: "column",
		alignItems: "stretch",
	},
	searchInput: {
		flex: 1,
		minWidth: 0,
		height: 24,
		paddingHorizontal: spacing.md,
		borderRadius: radius.md,
	},
	mobileSearchInput: {
		width: "100%",
		flex: 0,
		minHeight: 48,
		height: 48,
	},
	searchText: {
		fontFamily: typography.family,
		fontSize: typography.size.sm,
		lineHeight: typography.lineHeight.lg,
		fontWeight: typography.weight.regular,
	},
	divider: {
		width: 1,
		height: 24,
		backgroundColor: colors.border.default,
	},
	mobileDivider: {
		display: "none",
	},
	campusSelect: {
		width: 220,
		flexShrink: 0,
	},
	categorySelect: {
		width: 220,
		flexShrink: 0,
	},
	mobileSelect: {
		width: "100%",
		maxWidth: "100%",
		minWidth: 0,
		minHeight: 48,
	},
	mobileSearchButton: {
		width: "100%",
		maxWidth: "100%",
		alignSelf: "stretch",
	},
	selectText: {
		fontFamily: typography.family,
		fontSize: typography.size.sm,
		lineHeight: typography.lineHeight.lg,
		fontWeight: typography.weight.regular,
	},
});
