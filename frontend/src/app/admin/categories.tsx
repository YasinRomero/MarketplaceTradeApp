import { Footer } from "@/components/common/Footer";
import { Header } from "@/components/common/Header";
import { AdminCategoriesSection } from "@/components/sections/Admin/AdminCategoriesSection";
import { useRef } from "react";
import { ScrollView, StyleSheet } from "react-native";

export default function AdminCategoriesScreen() {
	const scrollRef = useRef<ScrollView>(null);
	const scrollToTop = () => {
		scrollRef.current?.scrollTo({ y: 0, animated: true });
	};

	return (
		<ScrollView
			ref={scrollRef}
			style={styles.screen}
			contentContainerStyle={styles.contentContainer}
			stickyHeaderIndices={[0]}
		>
			<Header />
			<AdminCategoriesSection onUpdated={scrollToTop} />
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
