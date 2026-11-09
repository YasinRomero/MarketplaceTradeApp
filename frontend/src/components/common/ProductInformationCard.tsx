import { HeaderSections } from "@/components/common/HeaderSections";
import { InputTextArea } from "@/components/common/InputTextArea";
import { InputWithLabel } from "@/components/common/InputWithLabel";
import { Message } from "@/components/common/Message";
import { SelectLabel } from "@/components/common/SelectLabel";
import { News, Tune } from "@/components/icons";
import { uploadProductImage } from "@/lib/image-upload";
import { ButtonOutline, ButtonRounded } from "@/components/ui/Button";
import { ApiId } from "@/schemas/product.schema";
import { colors, radius, responsive, spacing } from "@/theme";
import { useState } from "react";
import { Image, Platform, StyleProp, StyleSheet, Switch, Text, useWindowDimensions, View, ViewStyle } from "react-native";

export interface PublicationCategory {
	id: ApiId;
	nombre: string;
}

export interface ProductInformation {
	titulo: string;
	descripcion: string;
	categoriaId: ApiId | "";
	atributos: { nombre: string; valor: string }[];
	imagenes: string[];
	soloMismaCategoria: boolean;
}

export interface ProductInformationCardProps {
	value: ProductInformation;
	categories: PublicationCategory[];
	campusName?: string;
	disabled?: boolean;
	onChange: (product: ProductInformation) => void;
	onImagePress?: () => void;
	onUploadingChange?: (uploading: boolean) => void;
	style?: StyleProp<ViewStyle>;
}

export function ProductInformationCard({
	value,
	categories,
	campusName,
	disabled = false,
	onChange,
	onImagePress,
	onUploadingChange,
	style,
}: ProductInformationCardProps) {
	const { width } = useWindowDimensions();
	const isTabletDown = responsive.isTabletDown(width);
	const [visibleImages, setVisibleImages] = useState<Record<number, boolean>>({});
	const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
	const [uploadError, setUploadError] = useState<string | null>(null);
	const selectedCategory = categories.find((category) => String(category.id) === String(value.categoriaId))?.nombre;
	// RN-05: Calcular fotografías faltantes para Electrónica.
	const isElectronics = selectedCategory?.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase() === "electronica";
	const missingPhotos = Math.max(0, 3 - value.imagenes.filter((url) => url.trim()).length);

	const updateAttribute = (index: number, field: "nombre" | "valor", fieldValue: string) => {
		onChange({
			...value,
			atributos: value.atributos.map((attribute, attributeIndex) =>
				attributeIndex === index ? { ...attribute, [field]: fieldValue } : attribute,
			),
		});
	};

	const updateImage = (index: number, url: string) => {
		onChange({
			...value,
			imagenes: value.imagenes.map((image, imageIndex) => (imageIndex === index ? url : image)),
		});
	};

	const openFilePicker = (index: number) => {
		if (Platform.OS !== "web" || disabled || uploadingIndex !== null) return;
		const input = document.createElement("input");
		input.type = "file";
		input.accept = "image/jpeg,image/png,image/webp,image/gif";
		input.onchange = async () => {
			const file = input.files?.[0];
			if (!file) return;
			setUploadingIndex(index);
			setUploadError(null);
			onUploadingChange?.(true);
			try {
				const imageUrl = await uploadProductImage(file);
				updateImage(index, imageUrl);
				setVisibleImages((current) => ({ ...current, [index]: true }));
			} catch (error) {
				setUploadError(error instanceof Error ? error.message : "No se pudo subir la imagen.");
			} finally {
				setUploadingIndex(null);
				onUploadingChange?.(false);
			}
		};
		input.click();
	};

	const showImage = (index: number) => {
		setVisibleImages((current) => ({ ...current, [index]: true }));
		onImagePress?.();
	};

	return (
		<View style={[styles.card, isTabletDown && styles.mobileCard, style]}>
			<HeaderSections
				icon={<News size={20} color={colors.text.secondary} />}
				title="Información del producto"
				description="Completa los datos principales para publicar tu producto."
			/>

			<InputWithLabel
				label="Título del producto"
				value={value.titulo}
				onChangeText={(titulo) => onChange({ ...value, titulo })}
				placeholder="Ej. Calculadora científica"
				editable={!disabled}
			/>

			<SelectLabel
				label="Categoría"
				value={selectedCategory ?? "Selecciona una categoría"}
				options={categories.map((category) => category.nombre)}
				onChange={(name) => {
					const category = categories.find((item) => item.nombre === name);
					if (category) onChange({ ...value, categoriaId: category.id });
				}}
				disabled={disabled || categories.length === 0}
			/>

			{/* RN-04: Opción Solo misma categoría en publicaciones. */}
			<View style={styles.preferenceRow}>
				<View style={styles.preferenceText}>
					<Text style={styles.preferenceTitle}>Solo misma categoría</Text>
					<Text style={styles.preferenceHint}>Recibir únicamente propuestas de artículos de esta categoría.</Text>
				</View>
				<Switch accessibilityLabel="Solo misma categoría" value={value.soloMismaCategoria} disabled={disabled} onValueChange={(soloMismaCategoria) => onChange({ ...value, soloMismaCategoria })} />
			</View>

			{campusName && (
				<Message
					title="Sede de la publicación"
					message={`${campusName}. La sede se toma automáticamente de tu cuenta.`}
				/>
			)}

			<InputTextArea
				label="Descripción"
				value={value.descripcion}
				onChangeText={(descripcion) => onChange({ ...value, descripcion })}
				placeholder="Describe el estado, uso y detalles importantes."
				editable={!disabled}
				inputStyle={styles.descriptionInput}
			/>

			<View style={styles.properties}>
				<HeaderSections size="medium" icon={<Tune size={12} />} title="Características" />
				{value.atributos.map((attribute, index) => (
					<View key={`attribute-${index}`} style={[styles.row, isTabletDown && styles.mobileRow]}>
						<InputWithLabel
							label="Nombre"
							value={attribute.nombre}
							onChangeText={(name) => updateAttribute(index, "nombre", name)}
							placeholder="Ej. Marca"
							editable={!disabled}
							containerStyle={styles.flexField}
						/>
						<InputWithLabel
							label="Valor"
							value={attribute.valor}
							onChangeText={(attributeValue) => updateAttribute(index, "valor", attributeValue)}
							placeholder="Ej. Casio"
							editable={!disabled}
							containerStyle={styles.flexField}
						/>
						<ButtonOutline
							disabled={disabled}
							onPress={() =>
								onChange({
									...value,
									atributos: value.atributos.filter((_, itemIndex) => itemIndex !== index),
								})
							}
						>
							Quitar
						</ButtonOutline>
					</View>
				))}
				<ButtonOutline
					disabled={disabled}
					onPress={() => onChange({ ...value, atributos: [...value.atributos, { nombre: "", valor: "" }] })}
				>
					Agregar atributo
				</ButtonOutline>
			</View>

			<View style={styles.properties}>
				<HeaderSections size="medium" title="Fotografías del producto" description="Sube imágenes desde tu dispositivo o utiliza URLs." />
				{value.imagenes.map((image, index) => (
					<View key={`image-${index}`} style={styles.properties}>
						<View style={[styles.row, isTabletDown && styles.mobileRow]}>
							<InputWithLabel
								label={`Imagen ${index + 1}`}
								value={image}
								onChangeText={(url) => updateImage(index, url)}
								placeholder="https://ejemplo.com/producto.jpg"
								autoCapitalize="none"
								keyboardType="url"
								editable={!disabled && uploadingIndex === null}
								containerStyle={styles.flexField}
							/>
							<ButtonRounded disabled={disabled || uploadingIndex !== null} onPress={() => openFilePicker(index)}>
								{uploadingIndex === index ? "Subiendo..." : "Subir desde dispositivo"}
							</ButtonRounded>
							<ButtonOutline disabled={disabled || uploadingIndex !== null} onPress={() =>
								onChange({ ...value, imagenes: value.imagenes.filter((_, itemIndex) => itemIndex !== index) })
							}>
								Quitar
							</ButtonOutline>
							<ButtonOutline disabled={disabled || !image.trim()} onPress={() => showImage(index)}>
								Ver imagen
							</ButtonOutline>
						</View>
						{visibleImages[index] && Boolean(image.trim()) && (
							<Image source={{ uri: image.trim() }} resizeMode="contain" style={styles.imagePreview} />
						)}
					</View>
				))}
				<ButtonOutline
					disabled={disabled || uploadingIndex !== null}
					onPress={() => onChange({ ...value, imagenes: [...value.imagenes, ""] })}
				>
					Agregar imagen
				</ButtonOutline>
				{uploadError && <Message title="No se pudo subir la imagen" message={uploadError} />}
				{isElectronics && missingPhotos > 0 && (
					<Message title="Fotografías para Electrónica" message={`Faltan ${missingPhotos} fotografía${missingPhotos === 1 ? "" : "s"} para guardar la publicación.`} />
				)}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	card: {
		width: "100%",
		padding: spacing.xl,
		gap: spacing.xl,
		backgroundColor: colors.background.surface,
		borderWidth: 1,
		borderColor: colors.border.default,
		borderRadius: radius.xl,
	},

	row: {
		width: "100%",
		flexDirection: "row",
		alignItems: "flex-end",
		gap: spacing.md,
	},

	flexField: {
		flex: 1,
		minWidth: 0,
	},

	preferenceRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md },
	preferenceText: { flex: 1, gap: spacing.xs },
	preferenceTitle: { fontSize: 15, color: colors.text.primary, fontWeight: "600" },
	preferenceHint: { fontSize: 12, color: colors.text.secondary },
	descriptionInput: {
		height: 108,
	},

	properties: {
		width: "100%",
		gap: spacing.md,
	},

	mobileCard: {
		padding: spacing.lg,
		gap: spacing.lg,
	},

	mobileRow: {
		flexDirection: "column",
		alignItems: "stretch",
	},

	imagePreview: {
		width: "100%",
		height: 180,
		borderRadius: radius.md,
	},

	imagePlaceholder: {
		width: "100%",
		height: 180,
		alignItems: "center",
		justifyContent: "center",
		backgroundColor: colors.background.page,
		borderWidth: 1,
		borderColor: colors.border.default,
		borderRadius: radius.md,
	},

	imagePlaceholderText: {
		color: colors.text.secondary,
	},
});
