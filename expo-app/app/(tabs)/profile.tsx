import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Href, useRouter } from 'expo-router';
import {
  Bell,
  ChevronRight,
  HelpCircle,
  Lock,
  LogIn,
  LogOut,
  Moon,
  Shield,
  Sun,
  User as UserIcon,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppShell } from '../../src/components/AppShell';
import { SectionCard } from '../../src/components/CivicBadges';
import { LanguageSwitcher } from '../../src/components/LanguageSwitcher';
import { useAuth } from '../../src/context/AuthContext';
import { useTheme } from '../../src/theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../../src/theme/tokens';

export default function ProfileSettingsScreen() {
  const { t } = useTranslation();
  const { colors, preference, setPreference, typography } = useTheme();
  const { user, logout } = useAuth();
  const router = useRouter();

  const go = (href: Href) => router.push(href);

  const linkRows: { label: string; href: Href; Icon: React.ComponentType<{ size?: number; color?: string }> }[] = [
    { label: t('nav.notifications'), href: '/notifications', Icon: Bell },
    { label: t('profile.privacySettingsLink'), href: '/privacy-settings', Icon: Lock },
    { label: t('profile.accessibilityLink'), href: '/accessibility', Icon: Shield },
    { label: t('profile.helpLink'), href: '/support', Icon: HelpCircle },
    { label: t('footer.feedback'), href: '/feedback', Icon: HelpCircle },
    { label: t('footer.aboutUs'), href: '/about', Icon: HelpCircle },
    { label: t('footer.founders'), href: '/founders', Icon: UserIcon },
    { label: t('footer.contactUs'), href: '/contact', Icon: HelpCircle },
    { label: t('footer.privacyPolicy'), href: '/privacy', Icon: Lock },
    { label: t('footer.termsConditions'), href: '/terms', Icon: Shield },
  ];

  return (
    <AppShell maxWidth={760}>
      <View style={styles.root}>
        <View style={{ gap: 4 }}>
          <Text style={[typography.h1, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
            {t('profile.title')}
          </Text>
          <Text style={[typography.bodyCompact, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
            {t('profile.subtitle')}
          </Text>
        </View>

        {/* Account summary */}
        <SectionCard style={styles.card}>
          {user ? (
            <View style={styles.userRow}>
              <View style={[styles.avatar, { backgroundColor: colors.bgSurfaceTint }]}>
                <UserIcon size={22} color={colors.brandPrimary} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[typography.h3, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                  {user.name}
                </Text>
                <Text style={[typography.bodyCompact, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                  {user.email} · {t(`roles.${user.role}`)}
                </Text>
              </View>
              <Pressable
                onPress={async () => {
                  await logout();
                  router.replace('/');
                }}
                style={[styles.outBtn, { borderColor: colors.statusDangerBorder, backgroundColor: colors.statusDangerBg }]}
              >
                <LogOut size={15} color={colors.statusDanger} />
                <Text style={[typography.caption, { color: colors.statusDanger, fontWeight: '700', fontFamily: fontFamilies.sans }]}>
                  {t('nav.signOut')}
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.userRow}>
              <Text style={[typography.body, { color: colors.textSecondary, flex: 1, fontFamily: fontFamilies.sans }]}>
                {t('profile.notSignedIn')}
              </Text>
              <Pressable
                onPress={() => go('/auth')}
                style={[styles.inBtn, { backgroundColor: colors.brandPrimary }]}
              >
                <LogIn size={15} color={colors.brandPrimaryText} />
                <Text style={[typography.label, { color: colors.brandPrimaryText, fontFamily: fontFamilies.sans }]}>
                  {t('profile.signInAction')}
                </Text>
              </Pressable>
            </View>
          )}
        </SectionCard>

        {/* Multilingual Switcher */}
        <SectionCard style={styles.card}>
          <Text style={[typography.h3, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
            {t('profile.languageSection')}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
            {t('profile.languageHelp')}
          </Text>
          <LanguageSwitcher variant="list" />
        </SectionCard>

        {/* Theme selector */}
        <SectionCard style={styles.card}>
          <Text style={[typography.h3, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
            {t('profile.themeSection')}
          </Text>
          <View style={styles.themeRow}>
            {(
              [
                { key: 'light', label: t('profile.lightMode'), Icon: Sun },
                { key: 'dark', label: t('profile.darkMode'), Icon: Moon },
                { key: 'system', label: t('profile.systemMode'), Icon: Shield },
              ] as const
            ).map((opt) => {
              const active = preference === opt.key;
              const Icon = opt.Icon;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => setPreference(opt.key)}
                  style={[
                    styles.themeBtn,
                    {
                      backgroundColor: active ? colors.bgSurfaceTint : colors.bgSurfaceMuted,
                      borderColor: active ? colors.brandPrimary : colors.borderHairline,
                    },
                  ]}
                >
                  <Icon size={16} color={active ? colors.brandPrimary : colors.textSecondary} />
                  <Text
                    style={[
                      typography.label,
                      { color: active ? colors.brandPrimary : colors.textPrimary, fontFamily: fontFamilies.sans },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </SectionCard>

        {/* Quick Links & Governance */}
        <SectionCard style={styles.card}>
          <Text style={[typography.h3, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
            {t('profile.workspaceLinks')}
          </Text>
          <View style={styles.linksWrap}>
            {linkRows.map((item) => {
              const Icon = item.Icon;
              return (
                <Pressable
                  key={item.href + item.label}
                  onPress={() => go(item.href)}
                  style={[styles.linkRow, { borderBottomColor: colors.borderHairline }]}
                >
                  <Icon size={17} color={colors.textSecondary} />
                  <Text style={[typography.body, { color: colors.textPrimary, flex: 1, fontFamily: fontFamilies.sans }]}>
                    {item.label}
                  </Text>
                  <ChevronRight size={17} color={colors.textMuted} />
                </Pressable>
              );
            })}
          </View>
        </SectionCard>
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.lg },
  card: { gap: spacing.md },
  userRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 99, alignItems: 'center', justifyContent: 'center' },
  outBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  inBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: radius.md,
  },
  themeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  themeBtn: {
    flex: 1,
    minWidth: 110,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: 10,
  },
  linksWrap: { gap: 2 },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 48,
    borderBottomWidth: 1,
  },
});
