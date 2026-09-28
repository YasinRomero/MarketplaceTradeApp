import { Footer } from "@/components/common/Footer";
import { Header } from "@/components/common/Header";
import { LoginSection } from "@/components/sections/Authentication/LoginSection";
import { ScrollView, StyleSheet } from "react-native";

export default function Login() {
	return (
		<ScrollView style={styles.screen} contentContainerStyle={styles.contentContainer} stickyHeaderIndices={[0]}>
			<Header />
			<LoginSection />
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
