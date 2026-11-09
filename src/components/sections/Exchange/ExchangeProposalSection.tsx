import { HeaderSections } from "@/components/common/HeaderSections";
import { Message } from "@/components/common/Message";
import { SelectLabel } from "@/components/common/SelectLabel";
import { ButtonOutline, ButtonRounded } from "@/components/ui/Button";
import { Api } from "@/lib/api";
import { logger } from "@/lib/logger";
import { ProductSchema, ProductType } from "@/schemas/product.schema";
import { useAuthStore } from "@/stores/auth.store";
import { colors, radius, responsive, spacing, typography } from "@/theme";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { StyleProp, StyleSheet, Text, useWindowDimensions, View, ViewStyle } from "react-native";

interface PendingRequestCapacity {
	nivelParticipacion: "INICIAL" | "FRECUENTE";
	pendientes: number;
	limite: number;
	disponibles: number;
}

interface ExchangeProposalSectionProps {
	productId?: string;
	style?: StyleProp<ViewStyle>;
}

export function ExchangeProposalSection({ productId, style }: ExchangeProposalSectionProps) {
	const router = useRouter();
	const { width } = useWindowDimensions();
	const isTabletDown = responsive.isTabletDown(width);
	const currentUser = useAuthStore((state) => state.currentUser);
	const [targetProduct, setTargetProduct] = useState<ProductType | null>(null);
	const [myProducts, setMyProducts] = useState<ProductType[]>([]);
	const [pendingCapacity, setPendingCapacity] = useState<PendingRequestCapacity | null>(null);
	const [offeredProductId, setOfferedProductId] = useState<number | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);

	useEffect(() => {
		if (!currentUser || !productId?.trim()) {
			setIsLoading(false);
			return;
		}

		let isActive = true;
		const loadContext = async () => {
			setIsLoading(true);
			setError(null);
			try {
				// RN-03: Consulta del cupo actualizado antes de proponer.
				const [targetResponse, ownedResponse, capacityResponse] = await Promise.all([
					Api<ProductType>(`/productos/${encodeURIComponent(productId)}`),
					Api<unknown[]>(`/productos?usuarioId=${encodeURIComponent(String(currentUser.id))}&estado=DISPONIBLE&estaVisible=true`),
					Api<PendingRequestCapacity>("/solicitudes/cupo"),
				]);
				const target = ProductSchema.parse(targetResponse);
				const ownedProducts = ownedResponse.map((item) => ProductSchema.parse(item))
					// RN-04: Filtrar productos ofrecibles según la categoría requerida.
					.filter((product) => !target.soloMismaCategoria || Number(product.categoriaId) === Number(target.categoriaId));
				if (!target.estaVisible || target.estado !== "DISPONIBLE") {
					throw new Error("Este producto ya no está disponible para intercambio.");
				}
				if (String(target.usuarioId) === String(currentUser.id)) {
					throw new Error("No puedes solicitar un intercambio por tu propio producto.");
				}
				if (isActive) {
					setTargetProduct(target);
					setMyProducts(ownedProducts);
					setPendingCapacity(capacityResponse);
				}
			} catch (loadError) {
				const message = loadError instanceof Error ? loadError.message : "No se pudo preparar el intercambio.";
				if (isActive) setError(message);
				logger.error("No se pudo cargar la propuesta de intercambio", loadError);
			} finally {
				if (isActive) setIsLoading(false);
			}
		};

		void loadContext();
		return () => {
			isActive = false;
		};
	}, [currentUser, productId]);

	// RN-03: Bloqueo visual al completar el máximo de solicitudes pendientes.
	const hasReachedLimit = pendingCapacity !== null && pendingCapacity.disponibles === 0;
	const options = useMemo(() => myProducts.map((product) => `${product.titulo} (#${product.id})`), [myProducts]);
	const selectedProduct = useMemo(
		() => myProducts.find((product) => Number(product.id) === offeredProductId) ?? null,
		[myProducts, offeredProductId],
	);

	const handleSelection = (option: string) => {
		const match = option.match(/\(#(\d+)\)$/);
		setOfferedProductId(match ? Number(match[1]) : null);
	};

	const submit = async () => {
		if (!targetProduct || !offeredProductId || isSubmitting || hasReachedLimit) return;
		setIsSubmitting(true);
		setError(null);
		setSuccess(null);

		try {
			await Api("/solicitudes", {
				method: "POST",
				body: JSON.stringify({
					productoSolicitadoId: Number(targetProduct.id),
					productoOfrecidoId: offeredProductId,
				}),
			});
			setSuccess("Solicitud enviada correctamente.");
			setTimeout(() => router.replace("/requests"), 700);
		} catch (submitError) {
			const message = submitError instanceof Error ? submitError.message : "No se pudo enviar la solicitud.";
			setError(message);
			logger.error("No se pudo crear la solicitud de intercambio", submitError);
		} finally {
			setIsSubmitting(false);
		}
	};

	if (isLoading) return <Message title="Cargando propuesta" message="Estamos preparando tu solicitud de intercambio." />;
	if (!currentUser || !targetProduct) {
		return <Message title="No se puede proponer el intercambio" message={error ?? "Inicia sesión y selecciona un producto disponible."} />;
	}

	const targetImage = [...(targetProduct.imagenes ?? [])].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0))[0];
	const offeredImage = selectedProduct
		? [...(selectedProduct.imagenes ?? [])].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0))[0]
		: undefined;

	return (
		<View style={[styles.section, isTabletDown && styles.mobileSection, style]}>
			<View style={styles.container}>
				<HeaderSections size="2xl" title="Proponer intercambio" description="Elige uno de tus productos disponibles para enviarlo como propuesta." />
				{/* RN-04: Informar la preferencia del dueño antes de enviar. */}
				{targetProduct.soloMismaCategoria && <Message title="Solo misma categoría" message="El dueño solo recibe propuestas con artículos de la misma categoría." />}
				{pendingCapacity && (
					<Text style={styles.detail}>Solicitudes pendientes: {pendingCapacity.pendientes} de {pendingCapacity.limite} (nivel {pendingCapacity.nivelParticipacion}).</Text>
				)}
				{hasReachedLimit && (
					<Message title="Límite de solicitudes alcanzado" message="Retira una solicitud pendiente o espera que se resuelva antes de enviar otra." />
				)}
				{error && <Message title="No se pudo enviar la solicitud" message={error} />}
				{success && <Message title="Solicitud enviada" message={success} />}
				<View style={[styles.columns, isTabletDown && styles.mobileColumns]}>
					<View style={styles.card}>
						<Text style={styles.label}>Producto solicitado</Text>
						{targetImage && <Image source={{ uri: targetImage.url }} contentFit="cover" style={styles.image} />}
						<Text style={styles.title}>{targetProduct.titulo}</Text>
						<Text style={styles.detail}>{targetProduct.sede?.nombre ?? "Sede institucional"}</Text>
					</View>
					<View style={styles.card}>
						<Text style={styles.label}>Tu producto ofrecido</Text>
						{offeredImage && <Image source={{ uri: offeredImage.url }} contentFit="cover" style={styles.image} />}
						{myProducts.length > 0 ? (
							<SelectLabel
								label="Selecciona una publicación"
								value={selectedProduct ? `${selectedProduct.titulo} (#${selectedProduct.id})` : "Selecciona uno de tus productos"}
								options={options}
								disabled={isSubmitting}
								onChange={handleSelection}
							/>
						) : (
							<Message title="No tienes productos compatibles" message={targetProduct.soloMismaCategoria ? "Necesitas un producto disponible de la misma categoría." : "Publica un producto disponible para poder proponer el intercambio."} />
						)}
						<View style={styles.actions}>
							<ButtonRounded disabled={!offeredProductId || isSubmitting || hasReachedLimit} onPress={() => void submit()}>
								{isSubmitting ? "Enviando..." : "Enviar solicitud"}
							</ButtonRounded>
							<ButtonOutline disabled={isSubmitting} onPress={() => router.back()}>Cancelar</ButtonOutline>
						</View>
					</View>
				</View>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	section: { width: "100%", padding: spacing["2xl"], backgroundColor: colors.background.page },
	mobileSection: { padding: spacing.lg },
	container: { width: "100%", maxWidth: 1100, alignSelf: "center", gap: spacing.xl },
	columns: { width: "100%", flexDirection: "row", gap: spacing.xl, alignItems: "flex-start" },
	mobileColumns: { flexDirection: "column" },
	card: { flex: 1, width: "100%", gap: spacing.md, padding: spacing.xl, backgroundColor: colors.background.surface, borderWidth: 1, borderColor: colors.border.default, borderRadius: radius.xl },
	image: { width: "100%", height: 220, borderRadius: radius.lg },
	label: { fontFamily: typography.family, fontSize: typography.size.xs, fontWeight: typography.weight.semibold, color: colors.text.secondary },
	title: { fontFamily: typography.family, fontSize: typography.size.lg, fontWeight: typography.weight.bold, color: colors.text.primary },
	detail: { fontFamily: typography.family, fontSize: typography.size.sm, color: colors.text.secondary },
	actions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
});
