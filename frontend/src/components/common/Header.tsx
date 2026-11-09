import { Add, Close, KeyboardArrowDown, Menu, School } from "@/components/icons";
import { ButtonGhost, ButtonIcon, ButtonRounded } from "@/components/ui/Button";
import { ROLES } from "@/lib/constants";
import { logger } from "@/lib/logger";
import { useAuthStore } from "@/stores/auth.store";
import { boxShadows, colors, radius, responsive, spacing, typography } from "@/theme";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";

export function Header() {
	const router = useRouter();
	const { width } = useWindowDimensions();
	const isMobile = responsive.isTabletDown(width);

	const currentUser = useAuthStore((state) => state.currentUser);
	const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
	const clearSession = useAuthStore((state) => state.clearSession);
	const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
	const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
	const [isMobileAccountOpen, setIsMobileAccountOpen] = useState(false);

	const isAdmin = currentUser?.rol === ROLES.ADMINISTRADOR;
	const fullName = currentUser ? `${currentUser.nombres} ${currentUser.apellidos}`.trim() : "";
	const initials = fullName
		.split(" ")
		.filter(Boolean)
		.map((part) => part[0])
		.slice(0, 2)
		.join("");

	const closeMobileMenu = () => {
		setIsMobileMenuOpen(false);
		setIsMobileAccountOpen(false);
	};

	const handleSignOut = () => {
		if (currentUser) logger.info(`Usuario cerró sesión: ${currentUser.correo}`);
		setIsProfileMenuOpen(false);
		closeMobileMenu();
		clearSession();
		router.replace("/auth/login");
	};

	const handleNavigate = (path: any) => {
		setIsProfileMenuOpen(false);
		closeMobileMenu();
		router.push(path);
	};

	// On phones and tablets, keep the header to one row. Render navigation in a
	// full-screen modal so it cannot cover the page while the menu is closed.
	if (isMobile) {
		return (
			<>
				<View style={styles.compactHeader}>
					<View style={styles.compactHeaderInner}>
						<Pressable onPress={() => handleNavigate("/")} style={styles.logo} accessibilityRole="button" accessibilityLabel="Ir al inicio">
							<View style={styles.logoIcon}>
								<School size={24} color={colors.action.primaryForeground} />
							</View>
							<Text style={styles.compactLogo}>Intido</Text>
						</Pressable>
						<ButtonIcon
							icon={<Menu size={24} color={colors.text.primary} />}
							color="ghost"
							onPress={() => setIsMobileMenuOpen(true)}
						/>
					</View>
				</View>

				<Modal
					visible={isMobileMenuOpen}
					animationType="slide"
					transparent={false}
					onRequestClose={closeMobileMenu}
				>
					<View style={styles.mobileMenuScreen}>
						<View style={styles.mobileMenuHeader}>
							<View style={styles.logo}>
							<View style={styles.logoIcon}>
								<School size={24} color={colors.action.primaryForeground} />
							</View>
							<Text style={styles.compactLogo}>Intido</Text>
						</View>
						<ButtonIcon
							icon={<Close size={26} color={colors.text.primary} />}
							color="ghost"
							onPress={closeMobileMenu}
						/>
						</View>

						<ScrollView
							style={styles.mobileMenuScroll}
							contentContainerStyle={styles.mobileMenuContent}
						>
							<Pressable style={styles.mobileMenuLink} onPress={() => handleNavigate("/marketplace")}>
								<Text style={styles.mobileMenuLinkText}>Marketplace</Text>
							</Pressable>
							<Pressable
								style={styles.mobileMenuLink}
								onPress={() => handleNavigate({ pathname: "/", params: { section: "functions" } })}
							>
								<Text style={styles.mobileMenuLinkText}>Cómo funciona</Text>
							</Pressable>

							<View style={styles.mobileSectionDivider} />

							{!isAuthenticated ? (
								<>
									<Pressable style={[styles.mobileMenuLink, styles.mobileLoginLink]} onPress={() => handleNavigate("/auth/login")}>
										<Text style={styles.mobileMenuLinkText}>Iniciar sesión</Text>
									</Pressable>
									<ButtonRounded
										onPress={() => handleNavigate("/auth/login")}
										icon={<Add size={18} color={colors.action.primaryForeground} />}
										style={styles.mobilePublishButton}
									>
										Publicar producto
									</ButtonRounded>
								</>
							) : (
								<>
									<ButtonRounded
										onPress={() => handleNavigate("/publish")}
										icon={<Add size={18} color={colors.action.primaryForeground} />}
										style={styles.mobilePublishButton}
									>
										Publicar producto
									</ButtonRounded>
									<Pressable
										style={styles.mobileMenuLink}
										onPress={() => setIsMobileAccountOpen((open) => !open)}
										accessibilityRole="button"
										accessibilityLabel="Opciones de cuenta"
										accessibilityState={{ expanded: isMobileAccountOpen }}
									>
										<View style={styles.mobileAccountToggle}>
											<View style={styles.mobileAccountIdentity}>
												<View style={styles.avatar}>
													<Text style={styles.avatarText}>{initials || "U"}</Text>
												</View>
												<View style={styles.mobileAccountDetails}>
													<Text numberOfLines={1} style={styles.mobileMenuLinkText}>{fullName || "Mi cuenta"}</Text>
													<Text numberOfLines={1} style={styles.profileEmail}>{currentUser?.correo}</Text>
												</View>
											</View>
											<View style={isMobileAccountOpen ? styles.mobileArrowOpen : undefined}>
												<KeyboardArrowDown size={24} color={colors.text.primary} />
											</View>
										</View>
									</Pressable>

									{isMobileAccountOpen && (
										<View style={styles.mobileSubmenu}>
											<Pressable style={styles.mobileSubmenuLink} onPress={() => handleNavigate("/profile")}>
												<Text style={styles.mobileSubmenuText}>Mi perfil</Text>
											</Pressable>
											<Pressable style={styles.mobileSubmenuLink} onPress={() => handleNavigate("/publications")}>
												<Text style={styles.mobileSubmenuText}>Mis publicaciones</Text>
											</Pressable>
											<Pressable style={styles.mobileSubmenuLink} onPress={() => handleNavigate("/requests")}>
												<Text style={styles.mobileSubmenuText}>Mis solicitudes</Text>
											</Pressable>
											{isAdmin && (
												<>
													<Text style={styles.mobileAdminLabel}>Panel de administración</Text>
													<Pressable style={styles.mobileSubmenuLink} onPress={() => handleNavigate("/admin/categories")}>
														<Text style={styles.mobileSubmenuText}>Categorías</Text>
													</Pressable>
													<Pressable style={styles.mobileSubmenuLink} onPress={() => handleNavigate("/admin/locations")}>
														<Text style={styles.mobileSubmenuText}>Sedes</Text>
													</Pressable>
													<Pressable style={styles.mobileSubmenuLink} onPress={() => handleNavigate("/admin/users")}>
														<Text style={styles.mobileSubmenuText}>Usuarios</Text>
													</Pressable>
													<Pressable style={styles.mobileSubmenuLink} onPress={() => handleNavigate("/admin/metrics")}>
														<Text style={styles.mobileSubmenuText}>Métricas de negocio</Text>
													</Pressable>
												</>
											)}
											<Pressable style={styles.mobileSubmenuLink} onPress={handleSignOut}>
												<Text style={styles.mobileSignOutText}>Cerrar sesión</Text>
											</Pressable>
										</View>
									)}
								</>
							)}
						</ScrollView>
					</View>
				</Modal>
			</>
		);
	}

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
						<ButtonGhost onPress={() => router.push({ pathname: "/", params: { section: "functions" } })}>
							Cómo funciona
						</ButtonGhost>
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
								<View style={styles.profileMenu}>
									<Pressable onPress={() => handleNavigate("/profile")} style={styles.menuItem}>
										<Text style={styles.menuItemText}>Mi perfil</Text>
									</Pressable>
									<Pressable onPress={() => handleNavigate("/publications")} style={styles.menuItem}>
										<Text style={styles.menuItemText}>Mis publicaciones</Text>
									</Pressable>
									<Pressable onPress={() => handleNavigate("/requests")} style={styles.menuItem}>
										<Text style={styles.menuItemText}>Mis solicitudes</Text>
									</Pressable>

									{isAdmin && (
										<>
											<View style={styles.adminSectionLabel}>
												<Text style={styles.adminSectionLabelText}>
													Panel de administración
												</Text>
											</View>

											<Pressable
												onPress={() => handleNavigate("/admin/categories")}
												style={styles.menuItemAdmin}
											>
												<Text style={styles.menuItemText}>Categorías</Text>
											</Pressable>

											<Pressable
												onPress={() => handleNavigate("/admin/locations")}
												style={styles.menuItemAdmin}
											>
												<Text style={styles.menuItemText}>Sedes</Text>
											</Pressable>

											<Pressable
												onPress={() => handleNavigate("/admin/users")}
												style={styles.menuItemAdmin}
											>
												<Text style={styles.menuItemText}>Usuarios</Text>
											</Pressable>
											<Pressable
												onPress={() => handleNavigate("/admin/metrics")}
												style={styles.menuItemAdmin}
											>
												<Text style={styles.menuItemText}>Métricas de negocio</Text>
											</Pressable>
										</>
									)}

									<Pressable onPress={handleSignOut} style={[styles.menuItem, styles.separatorItem]}>
										<Text style={styles.signOutText}>Cerrar sesión</Text>
									</Pressable>
								</View>
							)}
						</View>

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

	menuItemAdmin: {
		marginLeft: spacing.sm,
		minHeight: 40,
		justifyContent: "center",
		paddingHorizontal: spacing.md,
	},

	menuItemText: {
		fontFamily: typography.family,
		fontSize: typography.size.sm,
		lineHeight: typography.lineHeight.md,
		fontWeight: typography.weight.medium,
		color: colors.text.primary,
	},

	separatorItem: {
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

	adminSectionLabel: {
		marginTop: spacing.xs,
		paddingTop: spacing.sm,
		paddingBottom: spacing.xs,
		paddingHorizontal: spacing.md,
		borderTopWidth: 1,
		borderTopColor: colors.border.default,
	},

	adminSectionLabelText: {
		fontFamily: typography.family,
		fontSize: typography.size.xs,
		lineHeight: typography.lineHeight.sm,
		fontWeight: typography.weight.bold,
		color: colors.text.secondary,
		textTransform: "uppercase",
	},


	// Compact navigation for screens below 1024px (phones + tablets).
	compactHeader: {
		width: "100%",
		height: 72,
		justifyContent: "center",
		paddingHorizontal: spacing.xl,
		backgroundColor: colors.background.surface,
		borderBottomWidth: 1,
		borderBottomColor: colors.border.default,
	},
	compactHeaderInner: {
		width: "100%",
		maxWidth: 1232,
		alignSelf: "center",
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
	},
	compactLogo: {
		fontFamily: typography.family,
		fontSize: typography.size.xl,
		fontWeight: typography.weight.bold,
		color: colors.text.primary,
	},
	mobileMenuScreen: {
		flex: 1,
		backgroundColor: colors.background.surface,
	},
	mobileMenuHeader: {
		height: 72,
		paddingHorizontal: spacing.xl,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		borderBottomWidth: 1,
		borderBottomColor: colors.border.default,
	},
	mobileMenuScroll: {
		flex: 1,
	},
	mobileMenuContent: {
		paddingHorizontal: spacing.xl,
		paddingTop: spacing.lg,
		paddingBottom: spacing["4xl"],
	},
	mobileMenuLink: {
		minHeight: 56,
		justifyContent: "center",
	},
	mobileLoginLink: {
		alignItems: "center",
	},
	mobileMenuLinkText: {
		fontFamily: typography.family,
		fontSize: typography.size.md,
		lineHeight: typography.lineHeight.xl,
		fontWeight: typography.weight.medium,
		color: colors.text.primary,
	},
	mobileSectionDivider: {
		height: 1,
		backgroundColor: colors.border.default,
		marginVertical: spacing.lg,
	},
	mobilePublishButton: {
		marginVertical: spacing.md,
		alignSelf: "stretch",
	},
	mobileAccountIdentity: {
		flex: 1,
		flexDirection: "row",
		alignItems: "center",
		gap: spacing.md,
	},
	mobileAccountDetails: {
		flex: 1,
	},
	mobileSignOutText: {
		fontFamily: typography.family,
		fontSize: typography.size.base,
		lineHeight: typography.lineHeight.xl,
		fontWeight: typography.weight.semibold,
		color: colors.action.primary,
	},
	mobileAccountToggle: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		gap: spacing.md,
	},
	mobileArrowOpen: {
		transform: [{ rotate: "180deg" }],
	},
	mobileSubmenu: {
		marginTop: spacing.xs,
		marginLeft: spacing.sm,
		paddingLeft: spacing.lg,
		borderLeftWidth: 1,
		borderLeftColor: colors.border.default,
	},
	mobileSubmenuLink: {
		minHeight: 48,
		justifyContent: "center",
	},
	mobileSubmenuText: {
		fontFamily: typography.family,
		fontSize: typography.size.base,
		lineHeight: typography.lineHeight.xl,
		fontWeight: typography.weight.regular,
		color: colors.text.primary,
	},
	mobileAdminLabel: {
		fontFamily: typography.family,
		fontSize: typography.size.xs,
		lineHeight: typography.lineHeight.lg,
		fontWeight: typography.weight.semibold,
		color: colors.text.secondary,
		textTransform: "uppercase",
		paddingTop: spacing.lg,
		paddingBottom: spacing.xs,
	},
	mobileHeader: {
		paddingHorizontal: spacing.lg,
		paddingTop: spacing.lg,
		paddingBottom: spacing.lg,
	},
	mobileNavigation: {
		display: "flex",
		width: "100%",
		justifyContent: "center",
		paddingTop: spacing.sm,
		borderTopWidth: 1,
		borderTopColor: colors.border.default,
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
		flexWrap: "wrap",
		justifyContent: "space-between",
	},
});
