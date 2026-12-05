import React, { useState } from 'react';
import {
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Href, usePathname, useRouter } from 'expo-router';
import { Bell, LogOut, Menu, Moon, Sun, User as UserIcon, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { useResponsiveWidth } from '../hooks/useResponsiveWidth';
import { useTheme } from '../theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../theme/tokens';
import { BrandLogo } from './BrandLogo';
import { LanguageSwitcher } from './LanguageSwitcher';
import { WebFooter } from './WebFooter';

interface AppShellProps {
  children: React.ReactNode;
  scroll?: boolean;
  showWebFooter?: boolean;
  beforeFooter?: React.ReactNode;
  showGridBackground?: boolean;
  maxWidth?: number;
  refreshing?: boolean;
  onRefresh?: () => void;
}

export function AppShell({
  children,
  scroll = true,
  showWebFooter = true,
  beforeFooter,
  showGridBackground = false,
  maxWidth = 1200,
  refreshing = false,
  onRefresh,
}: AppShellProps) {
  const { colors, mode, toggleTheme, typography } = useTheme();
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const effectiveWidth = useResponsiveWidth(1200);
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isWeb = Platform.OS === 'web';
  const isDesktop = effectiveWidth >= 960;
  const isCompactPhone = effectiveWidth < 460;

  const dashboardHref: Href =
    user?.role === 'authority'
      ? '/authority'
      : user?.role === 'worker'
        ? '/worker'
        : user
          ? '/citizen'
          : '/(tabs)/dashboard';

  const navItems: { label: string; href: Href; match: string[] }[] = [
    { label: t('nav.home'), href: '/', match: ['/', '/index'] },
    { label: t('nav.map'), href: '/(tabs)/map', match: ['/map'] },
    { label: t('nav.report'), href: '/(tabs)/report', match: ['/report'] },
    { label: t('nav.track'), href: '/track', match: ['/track'] },
    { label: t('nav.dashboard'), href: dashboardHref, match: ['/dashboard', '/citizen', '/authority', '/worker'] },
    { label: t('nav.about'), href: '/about', match: ['/about'] },
    { label: t('nav.support'), href: '/support', match: ['/support', '/faq', '/help'] },
    { label: t('nav.contact'), href: '/contact', match: ['/contact'] },
  ];

  const navigate = (href: Href) => {
    setMobileMenuOpen(false);
    router.push(href);
  };

  const handleSignOut = async () => {
    setMobileMenuOpen(false);
    await logout();
    router.replace('/');
  };

  const webNavbar = isWeb ? (
    <View
      style={[
        styles.navbar,
        {
          backgroundColor:
            mode === 'dark' ? 'rgba(17, 27, 23, 0.92)' : 'rgba(255, 253, 249, 0.92)',
          borderBottomColor: colors.borderHairline,
        },
        Platform.OS === 'web'
          ? ({
              position: 'sticky',
              top: 0,
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
            } as unknown as object)
          : undefined,
      ]}
    >
      <View style={styles.navInner}>
        <Pressable onPress={() => navigate('/')} accessibilityRole="link" style={{ flexShrink: 1 }}>
          <BrandLogo size={isCompactPhone ? 28 : 32} />
        </Pressable>

        {isDesktop ? (
          <View style={styles.navLinksRow}>
            {navItems.map((item) => {
              const active = item.match.some((m) => (m === '/' ? pathname === '/' : pathname.startsWith(m)));
              return (
                <Pressable
                  key={item.label}
                  onPress={() => navigate(item.href)}
                  accessibilityRole="link"
                  style={[
                    styles.navLinkItem,
                    active
                      ? {
                          borderBottomWidth: 2,
                          borderBottomColor: colors.brandPrimary,
                        }
                      : {
                          borderBottomWidth: 2,
                          borderBottomColor: 'transparent',
                        },
                  ]}
                >
                  <Text
                    style={[
                      typography.label,
                      {
                        color: active ? colors.brandPrimary : colors.textSecondary,
                        fontFamily: fontFamilies.sans,
                      },
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        <View style={styles.navRight}>
          <LanguageSwitcher variant="compact" />

          <Pressable
            onPress={toggleTheme}
            accessibilityRole="button"
            accessibilityLabel={mode === 'dark' ? t('nav.themeLight') : t('nav.themeDark')}
            style={[
              styles.iconBtn,
              { backgroundColor: colors.bgSurfaceMuted, borderColor: colors.borderHairline },
            ]}
          >
            {mode === 'dark' ? (
              <Sun size={16} color={colors.textPrimary} />
            ) : (
              <Moon size={16} color={colors.textPrimary} />
            )}
          </Pressable>

          {user && isDesktop ? (
            <>
              <Pressable
                onPress={() => navigate('/notifications')}
                accessibilityRole="button"
                accessibilityLabel={t('nav.notifications')}
                style={[
                  styles.iconBtn,
                  { backgroundColor: colors.bgSurfaceMuted, borderColor: colors.borderHairline },
                ]}
              >
                <Bell size={16} color={colors.textPrimary} />
              </Pressable>
              <Pressable
                onPress={() => navigate('/(tabs)/profile')}
                style={[
                  styles.userChip,
                  { backgroundColor: colors.bgSurfaceMuted, borderColor: colors.borderHairline },
                ]}
              >
                <UserIcon size={14} color={colors.brandPrimary} />
                <Text
                  style={[typography.caption, { color: colors.textPrimary, maxWidth: 110, fontFamily: fontFamilies.sans }]}
                  numberOfLines={1}
                >
                  {user.name}
                </Text>
              </Pressable>
              <Pressable
                onPress={handleSignOut}
                accessibilityRole="button"
                accessibilityLabel={t('nav.signOut')}
                style={[
                  styles.iconBtn,
                  { backgroundColor: colors.bgSurfaceMuted, borderColor: colors.borderHairline },
                ]}
              >
                <LogOut size={15} color={colors.textSecondary} />
              </Pressable>
            </>
          ) : !user && isDesktop ? (
            <Pressable
              onPress={() => navigate('/auth')}
              style={[styles.signInBtn, { backgroundColor: colors.brandPrimary }]}
            >
              <Text style={[typography.label, { color: colors.brandPrimaryText, fontFamily: fontFamilies.sans }]}>
                {t('nav.signIn')}
              </Text>
            </Pressable>
          ) : null}

          {!isDesktop ? (
            <Pressable
              onPress={() => setMobileMenuOpen((v) => !v)}
              accessibilityRole="button"
              accessibilityLabel={t('nav.openMenu')}
              style={[
                styles.iconBtn,
                { backgroundColor: colors.bgSurfaceMuted, borderColor: colors.borderHairline },
              ]}
            >
              {mobileMenuOpen ? (
                <X size={18} color={colors.textPrimary} />
              ) : (
                <Menu size={18} color={colors.textPrimary} />
              )}
            </Pressable>
          ) : null}
        </View>
      </View>

      {!isDesktop && mobileMenuOpen ? (
        <View
          style={[
            styles.mobileDrawer,
            { backgroundColor: colors.bgSurface, borderTopColor: colors.borderHairline },
          ]}
        >
          {navItems.map((item) => (
            <Pressable
              key={item.label}
              onPress={() => navigate(item.href)}
              style={[styles.drawerItem, { borderBottomColor: colors.borderHairline }]}
            >
              <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                {item.label}
              </Text>
            </Pressable>
          ))}
          <Pressable
            onPress={() => navigate('/founders')}
            style={[styles.drawerItem, { borderBottomColor: colors.borderHairline }]}
          >
            <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
              {t('nav.founders')}
            </Text>
          </Pressable>
          {user ? (
            <>
              <Pressable
                onPress={() => navigate('/notifications')}
                style={[styles.drawerItem, { borderBottomColor: colors.borderHairline }]}
              >
                <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                  {t('nav.notifications')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => navigate('/(tabs)/profile')}
                style={[styles.drawerItem, { borderBottomColor: colors.borderHairline }]}
              >
                <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                  {t('nav.profile')} ({user.name})
                </Text>
              </Pressable>
              <Pressable onPress={handleSignOut} style={styles.drawerItem}>
                <Text style={[typography.label, { color: colors.statusDanger, fontFamily: fontFamilies.sans }]}>
                  {t('nav.signOut')}
                </Text>
              </Pressable>
            </>
          ) : (
            <Pressable
              onPress={() => navigate('/auth')}
              style={[styles.drawerSignIn, { backgroundColor: colors.brandPrimary }]}
            >
              <Text style={[typography.label, { color: colors.brandPrimaryText, fontFamily: fontFamilies.sans }]}>
                {t('nav.signIn')}
              </Text>
            </Pressable>
          )}
        </View>
      ) : null}
    </View>
  ) : null;

  const contentInner = (
    <View style={[styles.mainContainer, { maxWidth }]}>
      {children}
    </View>
  );

  if (!scroll) {
    return (
      <SafeAreaView style={[styles.flex, { backgroundColor: colors.bgCanvas }]} edges={['top']}>
        {webNavbar}
        <View style={[styles.flex, styles.padded]}>{contentInner}</View>
      </SafeAreaView>
    );
  }

  const canvasGridStyle =
    isWeb && showGridBackground
      ? ({
          backgroundImage:
            mode === 'dark'
              ? 'linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)'
              : 'linear-gradient(to right, rgba(21,34,28,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(21,34,28,0.045) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
        } as unknown as object)
      : undefined;

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: colors.bgCanvas }, canvasGridStyle]} edges={isWeb ? [] : ['top']}>
      {webNavbar}
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} /> : undefined
        }
      >
        <View style={styles.padded}>{contentInner}</View>
        {beforeFooter ? beforeFooter : null}
        {isWeb && showWebFooter ? <WebFooter flushTop={Boolean(beforeFooter)} /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  navbar: {
    borderBottomWidth: 1,
    paddingHorizontal: spacing.lg,
    zIndex: 50,
  },
  navInner: {
    width: '100%',
    maxWidth: 1200,
    minHeight: 64,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  navLinksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  navLinkItem: {
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  navRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: 10,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  signInBtn: {
    height: 38,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileDrawer: {
    borderTopWidth: 1,
    paddingVertical: spacing.sm,
  },
  drawerItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  drawerSignIn: {
    marginTop: 10,
    minHeight: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  padded: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxl,
  },
  mainContainer: {
    width: '100%',
    alignSelf: 'center',
  },
});
