import { HeaderSections } from "@/components/common/HeaderSections";
import { Message } from "@/components/common/Message";
import { ButtonRounded } from "@/components/ui/Button";
import { API_ORIGIN, Api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import { colors, radius, spacing, typography } from "@/theme";
import { useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { io, Socket } from "socket.io-client";

export interface ChatSectionProps {
	reference?: { type: "solicitud" | "intercambio"; id: number };
}

interface ChatMessage {
	id: number;
	conversacionId: number;
	autorId: number;
	contenido: string;
	creadoEn: string;
	autor: {
		id: number;
		nombres: string;
		apellidos: string;
	};
}

interface Conversation {
	id: number;
	intercambioId: number;
	mensajes: ChatMessage[];
}

interface RequestReference {
	id: number;
	intercambio?: {
		id: number;
		conversacion?: { id: number } | null;
	} | null;
}

export function ChatSection({ reference }: ChatSectionProps) {
	const token = useAuthStore((state) => state.token);
	const currentUser = useAuthStore((state) => state.currentUser);
	const [conversation, setConversation] = useState<Conversation | null>(null);
	const [socket, setSocket] = useState<Socket | null>(null);
	const [text, setText] = useState("");
	const [isLoading, setIsLoading] = useState(true);
	const [isSending, setIsSending] = useState(false);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (!reference || !token) {
			setIsLoading(false);
			return;
		}

		let active = true;
		let liveSocket: Socket | null = null;

		const loadConversation = async () => {
			setIsLoading(true);
			setError(null);

			try {
				let request: RequestReference | undefined;

				if (reference.type === "solicitud") {
					request = await Api<RequestReference>(`/solicitudes/${reference.id}`);
				} else {
					const requests = await Api<RequestReference[]>("/solicitudes");
					request = requests.find((item) => item.intercambio?.id === reference.id);
				}

				const conversationId = request?.intercambio?.conversacion?.id;
				if (!conversationId) throw new Error("La conversación aún no está disponible para este intercambio.");

				const loadedConversation = await Api<Conversation>(`/conversaciones/${conversationId}`);
				if (!active) return;
				setConversation(loadedConversation);

				liveSocket = io(API_ORIGIN, {
					auth: { token },
					transports: ["websocket"],
				});

				liveSocket.on("connect_error", (socketError) => {
					if (active) setError(socketError.message || "No se pudo conectar al chat.");
				});

				liveSocket.on("chat:message", (message: ChatMessage) => {
					if (!active) return;
					setConversation((current) => {
						if (!current || current.mensajes.some((item) => item.id === message.id)) return current;
						return { ...current, mensajes: [...current.mensajes, message] };
					});
				});

				liveSocket.on("connect", () => {
					liveSocket?.emit("chat:join", { conversacionId: conversationId }, (response: { ok: boolean; error?: string }) => {
						if (!response.ok && active) setError(response.error ?? "No se pudo ingresar a la conversación.");
					});
				});

				setSocket(liveSocket);
			} catch (loadError) {
				if (active) setError(loadError instanceof Error ? loadError.message : "No se pudo cargar la conversación.");
			} finally {
				if (active) setIsLoading(false);
			}
		};

		void loadConversation();
		return () => {
			active = false;
			liveSocket?.disconnect();
			setSocket(null);
		};
	}, [reference?.id, reference?.type, token]);

	const sortedMessages = useMemo(
		() => [...(conversation?.mensajes ?? [])].sort((a, b) => new Date(a.creadoEn).getTime() - new Date(b.creadoEn).getTime()),
		[conversation?.mensajes],
	);

	const sendMessage = () => {
		const contenido = text.trim();
		if (!socket || !conversation || !contenido || isSending) return;
		setIsSending(true);
		setError(null);

		socket.timeout(10000).emit(
			"chat:send",
			{ conversacionId: conversation.id, contenido },
			(timeoutError: Error | null, response?: { ok: boolean; error?: string }) => {
				if (timeoutError) {
					setIsSending(false);
					setError("No se recibió confirmación del servidor. Comprueba tu conexión y recarga el chat antes de reintentar.");
					return;
				}
				setIsSending(false);
				if (response?.ok) {
					setText("");
					return;
				}
				setError(response?.error ?? "No se pudo enviar el mensaje.");
			},
		);
	};

	return (
		<View style={styles.section}>
			<View style={styles.content}>
				<HeaderSections title="Conversaciones" description="Coordinación privada en tiempo real entre participantes del intercambio." size="2xl" />
				{!reference && <Message title="Selecciona un intercambio" message="Abre el chat desde una solicitud aceptada." />}
				{isLoading && <Message title="Conectando al chat" message="Estamos cargando la conversación." />}
				{error && <Message title="Chat no disponible" message={error} />}
				{conversation && (
					<View style={styles.chatCard}>
						<ScrollView style={styles.messages} contentContainerStyle={styles.messagesContent}>
							{sortedMessages.length === 0 && <Text style={styles.empty}>Aún no hay mensajes. Puedes iniciar la coordinación.</Text>}
							{sortedMessages.map((message) => {
								const mine = Number(message.autorId) === Number(currentUser?.id);
								return (
									<View key={message.id} style={[styles.messageBubble, mine ? styles.mine : styles.theirs]}>
										<Text style={styles.author}>{mine ? "Tú" : `${message.autor.nombres} ${message.autor.apellidos}`}</Text>
										<Text style={styles.messageText}>{message.contenido}</Text>
										<Text style={styles.time}>{new Date(message.creadoEn).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</Text>
									</View>
								);
							})}
						</ScrollView>
						<View style={styles.composer}>
							<TextInput
								value={text}
								onChangeText={setText}
								placeholder="Escribe un mensaje..."
								placeholderTextColor={colors.text.secondary}
								style={styles.input}
								multiline
							/>
							<ButtonRounded disabled={!text.trim() || isSending || !socket?.connected} onPress={sendMessage}>
								{isSending ? "Enviando..." : "Enviar"}
							</ButtonRounded>
						</View>
					</View>
				)}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	section: { width: "100%", padding: spacing["2xl"], flex: 1, backgroundColor: colors.background.page },
	content: { width: "100%", maxWidth: 900, alignSelf: "center", gap: spacing.lg },
	chatCard: { minHeight: 520, overflow: "hidden", backgroundColor: colors.background.surface, borderWidth: 1, borderColor: colors.border.default, borderRadius: radius.xl },
	messages: { flex: 1, maxHeight: 560 },
	messagesContent: { padding: spacing.lg, gap: spacing.sm },
	empty: { padding: spacing.lg, textAlign: "center", fontFamily: typography.family, color: colors.text.secondary },
	messageBubble: { maxWidth: "78%", padding: spacing.md, gap: spacing.xs, borderRadius: radius.lg },
	mine: { alignSelf: "flex-end", backgroundColor: colors.background.subtle },
	theirs: { alignSelf: "flex-start", backgroundColor: colors.background.page },
	author: { fontFamily: typography.family, fontSize: typography.size.xs, fontWeight: typography.weight.semibold, color: colors.action.primary },
	messageText: { fontFamily: typography.family, fontSize: typography.size.sm, color: colors.text.primary },
	time: { fontFamily: typography.family, fontSize: typography.size.xs, color: colors.text.secondary },
	composer: { flexDirection: "row", alignItems: "flex-end", gap: spacing.sm, padding: spacing.md, borderTopWidth: 1, borderTopColor: colors.border.default },
	input: { flex: 1, minHeight: 44, maxHeight: 120, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderWidth: 1, borderColor: colors.border.default, borderRadius: radius.lg, color: colors.text.primary, fontFamily: typography.family },
});
