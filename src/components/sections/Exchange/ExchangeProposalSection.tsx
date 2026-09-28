import { HeaderSections } from "@/components/common/HeaderSections";
import { Message } from "@/components/common/Message";
import { SelectLabel } from "@/components/common/SelectLabel";
import { BadgeBlack } from "@/components/ui/Badge/BadgeBlack";
import { ButtonOutline, ButtonRounded } from "@/components/ui/Button";
import { Api } from "@/lib/api";
import { EXCHANGE_REQUEST_STATUSES, PRODUCT_STATUSES } from "@/lib/constants";
import { logger } from "@/lib/logger";
import { UserSessionType } from "@/schemas/auth.schema";
import { ExchangeProposalFormSchema, ExchangeRequestType } from "@/schemas/exchange.schema";
import { ApiId, ProductImageType, ProductSchema, ProductType } from "@/schemas/product.schema";
import { useAuthStore } from "@/stores/auth.store";
import { colors, radius, responsive, spacing, typography } from "@/theme";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { StyleProp, StyleSheet, Text, useWindowDimensions, View, ViewStyle } from "react-native";

interface ExchangeProposalSectionProps {
	productId?: string;
	style?: StyleProp<ViewStyle>;
}

const normalizeForeignId = (id: ApiId): ApiId => {
	const value = String(id);
	return /^\d+$/.test(value) ? Number(value) : id;
};

// F-10: la propuesta solo procede si mi publicación ofrecida sigue activa en la solicitud.
const activeRequestStates = [EXCHANGE_REQUEST_STATUSES.PENDIENTE, EXCHANGE_REQUEST_STATUSES.ACEPTADA] as const;

export function ExchangeProposalSection({ productId, style }: ExchangeProposalSectionProps) {
	const router = useRouter();
	const { width } = useWindowDimensions();
	const isTabletDown = responsive.isTabletDown(width);

	const currentUser = useAuthStore((state) => state.currentUser);
	const [targetProduct, setTargetProduct] = useState<ProductType | null>(null);
	const [targetOwner, setTargetOwner] = useState<UserSessionType | null>(null);
	const [targetImage, setTargetImage] = useState<ProductImageType | null>(null);
	const [myProducts, setMyProducts] = useState<ProductType[]>([]);
	const [myProductImages, setMyProductImages] = useState<ProductImageType[]>([]);
	const [myRequests, setMyRequests] = useState<ExchangeRequestType[]>([]);
	const [offeredProductId, setOfferedProductId] = useState<ApiId | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);

	useEffect(() => {
		if (!currentUser || !productId?.trim()) return;

		let isActive = true;
		const loadProposalContext = async () => {
			logger.info(`Cargando contexto de propuesta de intercambio para el producto: ${productId}`);
			setIsLoading(true);
			setError(null);

			try {
				const encodedProductId = encodeURIComponent(productId);

				const [loadedTarget, ownedProducts, ownedImages, sentRequests] = await Promise.all([
					Api<ProductType>(`/productos/${encodedProductId}`),
					Api<ProductType[]>(`/productos?usuarioId=${encodeURIComponent(String(currentUser.id))}`),
					Api<ProductImageType[]>("/productosImagenes"),
					Api<ExchangeRequestType[]>(
						`/solicitudesIntercambio?usuarioSolicitanteId=${encodeURIComponent(String(currentUser.id))}`,
					),
				]);

				const target = ProductSchema.parse(loadedTarget);
				const offerableProducts = ownedProducts.filter(
					(product) => product.estaVisible && product.estado === PRODUCT_STATUSES.DISPONIBLE,
				);

				if (isActive) {
					setTargetProduct(target);
					setMyProducts(offerableProducts);
					setMyProductImages(ownedImages);
					setMyRequests(sentRequests);
				}

				logger.info(
					`Contexto de propuesta de intercambio cargado: objetivo=${target.id}, productos ofrecibles=${offerableProducts.length}, solicitudes enviadas=${sentRequests.length}`,
				);

				const [owner, targetImages] = await Promise.all([
					Api<UserSessionType>(`/usuarios/${encodeURIComponent(String(target.usuarioId))}`).catch(() => null),
					Api<ProductImageType[]>(`/productosImagenes?productoId=${encodedProductId}`).catch(
						() => [] as ProductImageType[],
					),
				]);

				if (isActive) {
					setTargetOwner(owner);
					setTargetImage(
						[...targetImages].sort((first, second) => (first.orden ?? 0) - (second.orden ?? 0))[0] ?? null,
					);
				}
			} catch (loadError) {
				const message = loadError instanceof Error ? loadError.message : "No se pudo cargar la propuesta.";
				if (isActive) setError(message);
				logger.error(
					`No se pudo cargar el contexto de propuesta de intercambio para el producto ${productId}`,
					loadError,
				);
			} finally {
				if (isActive) setIsLoading(false);
			}
		};

		loadProposalContext();

		return () => {
			isActive = false;
		};
	}, [currentUser, productId]);

	const firstImageByProduct = useMemo(() => {
		const directory: Record<string, ProductImageType> = {};
		[...myProductImages]
			.sort((first, second) => (first.orden ?? 0) - (second.orden ?? 0))
			.forEach((image) => {
				const key = String(image.productoId);
				if (!directory[key]) directory[key] = image;
			});
		return directory;
	}, [myProductImages]);

	const offeredOptions = useMemo(
		() => myProducts.map((product) => `${product.titulo} (#${product.id})`),
		[myProducts],
	);

	const selectedOfferedProduct = useMemo(
		() => myProducts.find((product) => String(product.id) === String(offeredProductId)) ?? null,
		[myProducts, offeredProductId],
	);

	const offeredOptionValue = useMemo(() => {
		if (!selectedOfferedProduct) return "Selecciona uno de tus productos";
		return `${selectedOfferedProduct.titulo} (#${selectedOfferedProduct.id})`;
	}, [selectedOfferedProduct]);

	const handleSelectOfferedProduct = (option: string) => {
		const match = option.match(/\(#([^)]+)\)\s*$/);
		if (!match) return;
		const selectedId = match[1].trim();
		setOfferedProductId(selectedId);
		setError(null);
		setSuccess(null);
		logger.info(`Producto ofrecido seleccionado para la propuesta de intercambio: producto=${selectedId}`);
	};

	const handleSubmitProposal = async () => {
		if (!currentUser || !targetProduct || isSubmitting) return;

		setError(null);
		setSuccess(null);

		// F-10 paso 1: validar la forma de la propuesta antes de tocar el servidor.
		const validation = ExchangeProposalFormSchema.safeParse({
			productoSolicitadoId: targetProduct.id,
			productoOfrecidoId: offeredProductId,
		});

		if (!validation.success) {
			setError("Selecciona uno de tus productos para ofrecer en el intercambio.");
			logger.warn("Propuesta de intercambio rechazada porque no se seleccionó un producto ofrecido");
			return;
		}

		setIsSubmitting(true);

		try {
			// F-10 paso 2: reconfirmar en vivo que el producto solicitado sigue disponible.
			logger.info(`Verificando nuevamente la disponibilidad del producto objetivo: ${targetProduct.id}`);
			const freshTarget = ProductSchema.parse(
				await Api<ProductType>(`/productos/${encodeURIComponent(String(targetProduct.id))}`),
			);

			if (!freshTarget.estaVisible || freshTarget.estado !== PRODUCT_STATUSES.DISPONIBLE) {
				setError("Este producto ya no está disponible para nuevas solicitudes.");
				logger.warn(
					`Propuesta de intercambio rechazada porque el producto objetivo no está disponible: ${freshTarget.id}`,
				);
				return;
			}

			// F-10 paso 3: evitar solicitudes duplicadas activas mías sobre el mismo producto.
			const duplicatedRequest = myRequests.find(
				(request) =>
					String(request.productoSolicitadoId) === String(freshTarget.id) &&
					activeRequestStates.includes(request.estado as (typeof activeRequestStates)[number]),
			);

			if (duplicatedRequest) {
				setError(`Ya tienes una solicitud ${duplicatedRequest.estado.toLowerCase()} por este producto.`);
				logger.warn(
					`Propuesta de intercambio rechazada porque ya existe una solicitud activa: solicitud=${duplicatedRequest.id}`,
				);
				return;
			}

			// F-10 paso 4: registrar la solicitud PENDIENTE; el propietario la verá en Mis solicitudes.
			const now = new Date().toISOString();
			logger.info(
				`Creando solicitud de intercambio: solicitante=${currentUser.id}, producto solicitado=${freshTarget.id}, producto ofrecido=${validation.data.productoOfrecidoId}`,
			);

			await Api("/solicitudesIntercambio", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					usuarioSolicitanteId: normalizeForeignId(currentUser.id),
					productoSolicitadoId: freshTarget.id,
					productoOfrecidoId: validation.data.productoOfrecidoId,
					estado: EXCHANGE_REQUEST_STATUSES.PENDIENTE,
					creadoEn: now,
					actualizadoEn: null,
				}),
			});

			setSuccess("Tu solicitud de intercambio fue enviada. Puedes seguir su estado en Mis solicitudes.");
			logger.info(`Solicitud de intercambio creada para el producto objetivo: ${freshTarget.id}`);

			setTimeout(() => router.replace("/requests"), 900);
		} catch (submitError) {
			const message = submitError instanceof Error ? submitError.message : "No se pudo enviar la solicitud.";
			setError(message);
			logger.error("No se pudo crear la solicitud de intercambio", submitError);
		} finally {
			setIsSubmitting(false);
		}
	};

	if (isLoading) {
		return (
			<View style={[styles.section, isTabletDown && styles.mobileSection, style]}>
				<View style={styles.container}>
					<Message title="Cargando propuesta" message="Estamos preparando tu solicitud de intercambio." />
				</View>
			</View>
		);
	}

	if (!currentUser || !targetProduct) {
		return (
			<View style={[styles.section, isTabletDown && styles.mobileSection, style]}>
				<View style={styles.container}>
					<Message
						title="No se puede proponer el intercambio"
						message={error ?? "Inicia sesión y abre el detalle de un producto disponible."}
					/>
					<ButtonOutline onPress={() => router.push("/auth")}>Iniciar sesión</ButtonOutline>
				</View>
			</View>
		);
	}

	const targetOwnerName = targetOwner ? `${targetOwner.nombres} ${targetOwner.apellidos}`.trim() : null;

	return (
		<View style={[styles.section, isTabletDown && styles.mobileSection, style]}>
			<View style={styles.container}>
				<HeaderSections
					size="2xl"
					title="Proponer intercambio"
					description="Elige una de tus publicaciones para ofrecerla a cambio del producto solicitado."
				/>

				{error && <Message title="No se pudo enviar la solicitud" message={error} />}
				{success && <Message title="Solicitud enviada" message={success} />}

				<View style={[styles.columns, isTabletDown && styles.mobileColumns]}>
					<View style={styles.formColumn}>
						<View style={styles.card}>
							<Text style={styles.cardTitle}>Producto que solicitas</Text>
							<Text style={styles.summary}>{`${targetProduct.titulo} (#${targetProduct.id})`}</Text>
							<Text style={styles.detail}>
								{targetOwnerName
									? `Propietario: ${targetOwnerName}`
									: `Propietario: Usuario #${targetProduct.usuarioId}`}
							</Text>

							{myProducts.length === 0 ? (
								<Message
									title="No tienes productos para ofrecer"
									message="Publica un artículo disponible en tu cuenta y vuelve para proponer el intercambio."
								/>
							) : (
								<SelectLabel
									label="Tu producto ofrecido"
									value={offeredOptionValue}
									options={offeredOptions}
									disabled={isSubmitting}
									onChange={handleSelectOfferedProduct}
								/>
							)}

							<View style={styles.actions}>
								<ButtonRounded
									disabled={isSubmitting || myProducts.length === 0 || !offeredProductId}
									onPress={handleSubmitProposal}
								>
									{isSubmitting ? "Enviando solicitud..." : "Enviar solicitud de intercambio"}
								</ButtonRounded>
								<ButtonOutline disabled={isSubmitting} onPress={() => router.back()}>
									Cancelar
								</ButtonOutline>
							</View>
						</View>
					</View>

					<View style={[styles.previewColumn, isTabletDown && styles.mobilePreviewColumn]}>
						<View style={styles.card}>
							<View style={styles.previewBadges}>
								<BadgeBlack>Intercambio</BadgeBlack>
							</View>
							{targetImage ? (
								<Image
									source={{ uri: targetImage.url }}
									contentFit="contain"
									style={styles.previewImage}
								/>
							) : (
								<View style={[styles.previewImage, styles.previewImagePlaceholder]}>
									<Text style={styles.detail}>Sin imagen</Text>
								</View>
							)}
							<Text style={styles.cardTitle}>{targetProduct.titulo}</Text>
							<Text style={styles.detail}>{targetProduct.descripcion}</Text>

							{selectedOfferedProduct && (
								<View style={styles.offeredPreview}>
									<Text style={styles.cardTitle}>Ofreces a cambio</Text>
									{firstImageByProduct[String(selectedOfferedProduct.id)] && (
										<Image
											source={{ uri: firstImageByProduct[String(selectedOfferedProduct.id)].url }}
											contentFit="contain"
											style={styles.offeredPreviewImage}
										/>
									)}
									<Text style={styles.summary}>{selectedOfferedProduct.titulo}</Text>
									<Text style={styles.detail}>{selectedOfferedProduct.descripcion}</Text>
								</View>
							)}
						</View>
					</View>
				</View>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	section: {
		width: "100%",
		paddingTop: spacing.xl,
		paddingHorizontal: spacing["2xl"],
		paddingBottom: spacing["2xl"],
		backgroundColor: colors.background.page,
	},

	mobileSection: {
		paddingTop: spacing.lg,
		paddingHorizontal: spacing.lg,
	},

	container: {
		width: "100%",
		maxWidth: 1232,
		alignSelf: "center",
		gap: spacing.lg,
	},

	columns: {
		width: "100%",
		flexDirection: "row",
		alignItems: "flex-start",
		gap: spacing["2xl"],
	},

	mobileColumns: {
		flexDirection: "column",
	},

	formColumn: {
		flex: 1,
		minWidth: 0,
	},

	previewColumn: {
		width: 390,
		maxWidth: "100%",
	},

	mobilePreviewColumn: {
		width: "100%",
	},

	card: {
		width: "100%",
		padding: spacing.xl,
		gap: spacing.md,
		backgroundColor: colors.background.surface,
		borderWidth: 1,
		borderColor: colors.border.default,
		borderRadius: radius.xl,
	},

	cardTitle: {
		fontFamily: typography.family,
		fontSize: typography.size.md,
		fontWeight: typography.weight.bold,
		color: colors.text.primary,
	},
	summary: {
		fontFamily: typography.family,
		fontSize: typography.size.sm,
		fontWeight: typography.weight.semibold,
		color: colors.text.primary,
	},

	detail: {
		fontFamily: typography.family,
		fontSize: typography.size.sm,
		lineHeight: typography.lineHeight.lg,
		color: colors.text.secondary,
	},

	actions: {
		width: "100%",
		gap: spacing.sm,
		marginTop: spacing.sm,
	},

	previewBadges: {
		flexDirection: "row",
		gap: spacing.sm,
	},

	previewImage: {
		width: "100%",
		height: 180,
		borderRadius: radius.lg,
	},

	previewImagePlaceholder: {
		alignItems: "center",
		justifyContent: "center",
		backgroundColor: colors.background.subtle,
	},

	offeredPreview: {
		width: "100%",
		gap: spacing.sm,
		paddingTop: spacing.md,
		borderTopWidth: 1,
		borderTopColor: colors.border.default,
	},

	offeredPreviewImage: {
		width: "100%",
		height: 140,
		borderRadius: radius.lg,
	},
});
