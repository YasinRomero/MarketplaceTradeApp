import { HeaderSections } from "@/components/common/HeaderSections";
import { Message } from "@/components/common/Message";
import { colors, spacing } from "@/theme";
import { StyleSheet, View } from "react-native";

export interface ChatSectionProps {
	reference?: { type: "solicitud" | "intercambio"; id: number };
}

export function ChatSection({ reference }: ChatSectionProps) {
	return (
		<View style={styles.section}>
			<View style={styles.content}>
				<HeaderSections title="Conversaciones" description="Coordinación privada entre participantes de un intercambio." size="2xl" />
				<Message
					title="Chat pospuesto"
					message={reference ? `La conversación para ${reference.type} #${reference.id} se habilitará en una fase posterior.` : "Las conversaciones y mensajes se implementarán en una fase posterior, sin WebSockets en este hito."}
				/>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	section: { width: "100%", padding: spacing["2xl"], flex: 1, backgroundColor: colors.background.page },
	content: { width: "100%", maxWidth: 1232, alignSelf: "center", gap: spacing.lg },
});
