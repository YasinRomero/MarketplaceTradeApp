import { Footer } from "@/components/common/Footer";
import { Header } from "@/components/common/Header";
import { RegisterSection } from "@/components/sections/Authentication/RegisterSection";
import { ScrollView, StyleSheet } from "react-native";

export default function Register() {
	return (
		<ScrollView style={styles.screen} contentContainerStyle={styles.contentContainer} stickyHeaderIndices={[0]}>
			<Header />
			<RegisterSection />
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
