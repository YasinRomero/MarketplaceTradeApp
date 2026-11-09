import { Footer } from "@/components/common/Footer";
import { Header } from "@/components/common/Header";
import { AdminMetricsSection } from "@/components/sections/Admin/AdminMetricsSection";
import { ScrollView, StyleSheet } from "react-native";

export default function AdminMetricsScreen() {
	return (
		<ScrollView style={styles.screen} contentContainerStyle={styles.contentContainer} stickyHeaderIndices={[0]}>
			<Header />
			<AdminMetricsSection />
			<Footer />
		</ScrollView>
	);
}

const styles = StyleSheet.create({
	screen: { width: "100%", flex: 1 },
	contentContainer: { flexGrow: 1 },
});
