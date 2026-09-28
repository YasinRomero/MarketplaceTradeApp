import { AccountCircle, Add, Domain, KeyboardArrowDown, News, School, Tune } from "@/components/icons";
import { ButtonGhost, ButtonRounded } from "@/components/ui/Button";
import { logger } from "@/lib/logger";
import { useAuthStore } from "@/stores/auth.store";
import { boxShadows, colors, radius, responsive, spacing, typography } from "@/theme";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";

export function Header() {
	const router = useRouter();
	const { width } = useWindowDimensions();
	const isMobile = responsive.isTabletDown(width);

	const currentUser = useAuthStore((state) => state.currentUser);
	const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
	const clearSession = useAuthStore((state) => state.clearSession);
	const isAdmin = currentUser?.rol === "ADMINISTRADOR";
	const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
	const [isAdminMenuOpen, setIsAdminMenuOpen] = useState(false);

	const fullName = currentUser ? `${currentUser.nombres} ${currentUser.apellidos}`.trim() : "";
	const initials = fullName
		.split(" ")
		.filter(Boolean)
		.map((part) => part[0])
		.slice(0, 2)
		.join("");

	const handleSignOut = () => {
		if (currentUser) logger.info(`User logged out: ${currentUser.correo}`);
		setIsProfileMenuOpen(false);
		clearSession();
		router.replace("/auth/login");
	};

	return (
		<View style={[styles.header, isMobile && styles.mobileHeader]}>
			<View style={[styles.maxWidth, isMobile && styles.mobileMaxWidth]}>
				<View style={[styles.left, isMobile && styles.mobileLeft]}>
					<Pressable onPress={() => router.push("/")} style={styles.logo}>
						<View style={styles.logoIcon}>
							<School size={24} color={colors.action.primaryForeground} />
						</View>

						<Text style={styles.logoText}>Intido</Text>
					</Pressable>

					<View style={[styles.navigation, isMobile && styles.mobileNavigation]}>
						<ButtonGhost onPress={() => router.push("/marketplace")}>Marketplace</ButtonGhost>
						<ButtonGhost>Cómo funciona</ButtonGhost>
						<ButtonGhost>Ayuda</ButtonGhost>
					</View>
				</View>

				{!isAuthenticated ? (
					<View style={[styles.actions, isMobile && styles.mobileActions]}>
						<ButtonGhost
							onPress={() => router.push("/auth/login")}
							style={isMobile && styles.mobileActionButton}
						>
							Iniciar sesión
						</ButtonGhost>

						<ButtonRounded
							icon={<Add size={16} color={colors.action.primaryForeground} />}
							onPress={() => router.push("/auth/login")}
							style={isMobile && styles.mobileActionButton}
						>
							Publicar producto
						</ButtonRounded>
					</View>
				) : (
					<View style={[styles.loggedActions, isMobile && styles.mobileLoggedActions]}>
						<View style={styles.divider} />

						<View style={styles.profileMenuAnchor}>
							<Pressable
								accessibilityLabel="Abrir menú de usuario"
								onPress={() => setIsProfileMenuOpen((open) => !open)}
								style={[styles.profile, isMobile && styles.mobileProfile]}
							>
								<View style={styles.avatar}>
									<Text style={styles.avatarText}>{initials || "U"}</Text>
								</View>

								<View style={styles.profileInfo}>
									<Text numberOfLines={1} style={styles.profileName}>
										{fullName || "Usuario"}
									</Text>

									<Text numberOfLines={1} style={styles.profileEmail}>
										{currentUser?.correo}
									</Text>
								</View>

								<KeyboardArrowDown size={18} color={colors.text.secondary} />
							</Pressable>

							{isProfileMenuOpen && (
								<View accessibilityLabel="Menú de usuario" style={styles.profileMenu}>
									<Pressable
										onPress={() => {
											setIsProfileMenuOpen(false);
											router.push("/profile");
										}}
										style={styles.menuItem}
									>
										<Text style={styles.menuItemText}>Mi perfil</Text>
									</Pressable>

									<Pressable
										onPress={() => {
											setIsProfileMenuOpen(false);
											router.push("/publications");
										}}
										style={styles.menuItem}
									>
										<Text style={styles.menuItemText}>Mis publicaciones</Text>
									</Pressable>

									<Pressable
										onPress={() => {
											setIsProfileMenuOpen(false);
											router.push("/requests");
										}}
										style={styles.menuItem}
									>
										<Text style={styles.menuItemText}>Mis solicitudes</Text>
									</Pressable>															<Pressable onPress={handleSignOut} style={[styles.menuItem, styles.signOutItem]}>
										<Text style={styles.signOutText}>Cerrar sesión</Text>
									</Pressable>
								</View>
							)}
						</View>

						{isAdmin && (
							<View style={styles.profileMenuAnchor}>
								<Pressable
									accessibilityLabel="Abrir panel de administración"
									onPress={() => setIsAdminMenuOpen((open) => !open)}
									style={styles.adminTrigger}
								>
									<Tune size={16} color={colors.action.primary} />
									<Text style={styles.adminTriggerText}>Panel</Text>
									<KeyboardArrowDown size={16} color={colors.text.secondary} />
								</Pressable>

								{isAdminMenuOpen && (
									<View accessibilityLabel="Menú de administración" style={styles.profileMenu}>
										<Pressable
											onPress={() => {
												setIsAdminMenuOpen(false);
												router.push("/admin/categories");
											}}
											style={styles.menuItem}
										>
											<View style={styles.adminMenuItem}>
												<News size={16} color={colors.text.secondary} />
												<Text style={styles.menuItemText}>Categorías</Text>
											</View>
										</Pressable>

										<Pressable
											onPress={() => {
												setIsAdminMenuOpen(false);
												router.push("/admin/locations");
											}}
											style={styles.menuItem}
										>
											<View style={styles.adminMenuItem}>
												<Domain size={16} color={colors.text.secondary} />
												<Text style={styles.menuItemText}>Sedes</Text>
											</View>
										</Pressable>

										<Pressable
											onPress={() => {
												setIsAdminMenuOpen(false);
												router.push("/admin/users");
											}}
											style={styles.menuItem}
										>																<View style={styles.adminMenuItem}>
																	<AccountCircle size={16} color={colors.text.secondary} />
																	<Text style={styles.menuItemText}>Usuarios</Text>
																</View>
										</Pressable>
									</View>
								)}
							</View>
						)}

						<ButtonRounded
							icon={<Add size={16} color={colors.action.primaryForeground} />}
							onPress={() => router.push("/publish")}
							style={isMobile && styles.mobileLoggedPublishButton}
						>
							Publicar producto
						</ButtonRounded>
					</View>
				)}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	header: {
		width: "100%",
		minHeight: 73,
		justifyContent: "center",
		paddingVertical: spacing.md + 2,
		paddingHorizontal: spacing.xl,
		backgroundColor: colors.background.surface,
		borderBottomWidth: 1,
		borderBottomColor: colors.border.default,
	},
	maxWidth: {
		width: "100%",
		maxWidth: 1232,
		alignSelf: "center",
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
	},
	left: {
		flex: 1,
		flexDirection: "row",
		alignItems: "center",
		gap: spacing["2xl"],
	},
	logo: {
		flexDirection: "row",
		alignItems: "center",
		gap: spacing.md - 2,
	},
	logoIcon: {
		width: 36,
		height: 36,
		alignItems: "center",
		justifyContent: "center",
		backgroundColor: colors.action.primary,
		borderRadius: radius.lg,
	},
	logoText: {
		fontFamily: typography.family,
		fontSize: typography.size.md,
		lineHeight: typography.lineHeight.xl,
		fontWeight: typography.weight.bold,
		color: colors.text.primary,
	},
	navigation: {
		flexDirection: "row",
		alignItems: "center",
	},
	actions: {
		flexDirection: "row",
		alignItems: "center",
		gap: spacing.sm,
	},
	loggedActions: {
		flexDirection: "row",
		alignItems: "center",
		gap: spacing.sm,
	},
	divider: {
		width: 1,
		height: 20,
		marginHorizontal: spacing.xs,
		backgroundColor: colors.border.default,
	},
	profile: {
		minWidth: 233,
		height: 44,
		flexDirection: "row",
		alignItems: "center",
		paddingVertical: spacing.xs,
		paddingHorizontal: spacing.sm,
		gap: spacing.md - 2,
		borderRadius: radius.md,
	},
	avatar: {
		width: 36,
		height: 36,
		alignItems: "center",
		justifyContent: "center",
		backgroundColor: colors.background.subtle,
		borderWidth: 1,
		borderColor: colors.border.default,
		borderRadius: radius.full,
	},
	avatarText: {
		fontFamily: typography.family,
		fontSize: typography.size.xs,
		lineHeight: typography.lineHeight.md - 2,
		fontWeight: typography.weight.bold,
		color: colors.text.primary,
	},
	profileInfo: {
		flex: 1,
	},
	profileName: {
		fontFamily: typography.family,
		fontSize: typography.size.sm,
		lineHeight: typography.lineHeight.md,
		fontWeight: typography.weight.bold,
		color: colors.text.primary,
	},
	profileEmail: {
		fontFamily: typography.family,
		fontSize: typography.size.xs,
		lineHeight: typography.lineHeight.sm,
		fontWeight: typography.weight.regular,
		color: colors.text.secondary,
	},
	profileMenuAnchor: {
		position: "relative",
		zIndex: 2,
	},
	profileMenu: {
		position: "absolute",
		top: 50,
		right: 0,
		width: 220,
		paddingVertical: spacing.xs,
		backgroundColor: colors.background.surface,
		borderWidth: 1,
		borderColor: colors.border.default,
		borderRadius: radius.md,
		boxShadow: boxShadows.default,
	},
	menuItem: {
		minHeight: 40,
		justifyContent: "center",
		paddingHorizontal: spacing.md,
	},
	adminMenuItem: {
		flexDirection: "row",
		alignItems: "center",
		gap: spacing.sm,
	},
	adminTrigger: {
		minHeight: 40,
		flexDirection: "row",
		alignItems: "center",
		gap: spacing.xs,
		paddingHorizontal: spacing.sm,
		borderWidth: 1,
		borderColor: colors.border.default,
		borderRadius: radius.md,
		backgroundColor: colors.background.surface,
	},
	adminTriggerText: {
		fontFamily: typography.family,
		fontSize: typography.size.sm,
		fontWeight: typography.weight.medium,
		color: colors.action.primary,
	},
	menuItemText: {
		fontFamily: typography.family,
		fontSize: typography.size.sm,
		lineHeight: typography.lineHeight.md,
		fontWeight: typography.weight.medium,
		color: colors.text.primary,
	},
	signOutItem: {
		marginTop: spacing.xs,
		borderTopWidth: 1,
		borderTopColor: colors.border.default,
	},
	signOutText: {
		fontFamily: typography.family,
		fontSize: typography.size.sm,
		lineHeight: typography.lineHeight.md,
		fontWeight: typography.weight.medium,
		color: colors.action.primary,
	},
	mobileHeader: {
		paddingHorizontal: spacing.lg,
		paddingTop: spacing.lg,
		paddingBottom: spacing.lg,
	},
	mobileNavigation: {
		display: "none",
	},
	mobileProfile: {
		flex: 1,
		minWidth: 0,
	},
	mobileLoggedPublishButton: {
		width: "100%",
	},
	mobileActions: {
		width: "100%",
		flexDirection: "column",
	},
	mobileLoggedActions: {
		width: "100%",
		flexWrap: "wrap",
		justifyContent: "flex-end",
	},
	mobileActionButton: {
		width: "100%",
	},
	mobileMaxWidth: {
		flexDirection: "column",
		alignItems: "stretch",
		gap: spacing.sm,
	},
	mobileLeft: {
		width: "100%",
		flex: 0,
		justifyContent: "space-between",
	},
});
