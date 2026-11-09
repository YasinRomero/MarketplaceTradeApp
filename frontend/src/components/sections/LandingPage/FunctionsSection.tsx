import { LandingParagraph } from "@/components/common/LandingParagraph";
import { StepCard } from "@/components/common/StepCard";
import { colors, primitives, responsive, spacing, typography } from "@/theme";
import { LayoutChangeEvent, StyleSheet, Text, useWindowDimensions, View } from "react-native";

export function FunctionsSection({ onLayout }: { onLayout?: (event: LayoutChangeEvent) => void }) {
	const { width } = useWindowDimensions();
	const isMobile = responsive.isTabletDown(width);

	return (
		<View onLayout={onLayout} style={styles.section}>
			<View style={styles.titleSection}>
				<LandingParagraph
					subtitle="PROCESO SIMPLE Y SEGURO"
					title="¿Cómo funciona el intercambio universitario?"
					style={styles.paragraph}
					subtitleStyle={styles.subtitle}
					titleStyle={styles.title}
				/>
				<Text style={styles.description}>
					Un intercambio directo diseñado específicamente para la confianza de la comunidad estudiantil.
				</Text>
			</View>

			<View style={[styles.cards, isMobile && styles.mobileCards]}>
				<StepCard
					step="01"
					title="Encuentra un producto"
					description="Explora publicaciones disponibles y revisa su descripción, estado y sede institucional."
					tone="red"
				/>
				<StepCard
					step="02"
					title="Propón un intercambio"
					description="Selecciona uno de tus productos disponibles y envía una solicitud de intercambio al propietario."
					tone="blue"
				/>
				<StepCard
					step="03"
					title="Encuentro en punto oficial"
					description="Acuerden un encuentro presencial dentro del campus institucional y confirmen el intercambio por separado."
					tone="green"
				/>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	section: {
		width: "100%",
		alignItems: "center",
		paddingVertical: 64,
		paddingHorizontal: spacing["2xl"],
		gap: 64,
		backgroundColor: colors.background.surface,
	},

	titleSection: {
		width: "100%",
		maxWidth: 768,
		alignItems: "center",
	},

	paragraph: {
		alignItems: "center",
		paddingTop: 5,
		gap: 7,
	},

	subtitle: {
		textAlign: "center",
	},

	title: {
		maxWidth: 600,
		fontSize: typography.size["2xl"],
		lineHeight: typography.lineHeight["3xl"],
		textAlign: "center",
	},

	description: {
		maxWidth: 691,
		paddingTop: 10,
		fontFamily: typography.family,
		fontSize: typography.size.sm,
		lineHeight: typography.lineHeight.lg,
		fontWeight: typography.weight.regular,
		textAlign: "center",
		color: primitives.neutral[900],
	},

	cards: {
		width: "100%",
		maxWidth: 1216,
		flexDirection: "row",
		justifyContent: "center",
		alignItems: "flex-start",
		gap: spacing["2xl"],
	},

	mobileCards: {
		flexDirection: "column",
		alignItems: "center",
	},

	card: {
		flex: 1,
		maxWidth: 384,
		minHeight: 266,
	},

	blueCard: {
		backgroundColor: colors.background.surface,
	},

	greenCard: {
		backgroundColor: colors.background.surface,
	},

	blueStepText: {
		color: primitives.blue.main,
	},

	greenStepText: {
		color: primitives.green.main,
	},
});
