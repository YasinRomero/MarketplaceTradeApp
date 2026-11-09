import { Footer } from "@/components/common/Footer";
import { Header } from "@/components/common/Header";
import { CategorySection } from "@/components/sections/LandingPage/CategorySection";
import { FunctionsSection } from "@/components/sections/LandingPage/FunctionsSection";
import { HeroSection } from "@/components/sections/LandingPage/HeroSection";
import { ProceduresSection } from "@/components/sections/LandingPage/ProceduresSection";
import { PublishProductsSection } from "@/components/sections/LandingPage/PublishProductsSection";
import { useFilters } from "@/hooks/useFilters";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useRef } from "react";
import { LayoutChangeEvent, ScrollView, StyleSheet } from "react-native";

export default function HomeScreen() {
	const router = useRouter();
	const { section } = useLocalSearchParams<{ section?: string }>();
	const scrollViewRef = useRef<ScrollView>(null);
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

	const handleSearch = () => {
		router.push("/marketplace");
	};

	return (
		<ScrollView
			ref={scrollViewRef}
			style={styles.screen}
			contentContainerStyle={styles.contentContainer}
			stickyHeaderIndices={[0]}
		>
			<Header />
			<HeroSection
				searchBarProps={{
					searchValue: filters.search,
					location: selectedCampusName,
					category: selectedCategoryName,
					locationOptions: campusOptions,
					categoryOptions,
					onSearchChange: setSearch,
					onLocationChange: setCampus,
					onCategoryChange: setCategory,
					onSearchPress: handleSearch,
				}}
			/>
			<CategorySection onCategoryPress={() => router.push("/marketplace")} />
			<PublishProductsSection />
			<FunctionsSection
				onLayout={(event: LayoutChangeEvent) => {
					if (section === "functions") {
						scrollViewRef.current?.scrollTo({
							y: Math.max(0, event.nativeEvent.layout.y + 150),
							animated: true,
						});
					}
				}}
			/>
			<ProceduresSection />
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
});
