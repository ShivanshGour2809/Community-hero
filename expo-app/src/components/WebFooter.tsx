import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Href, useRouter } from 'expo-router';
import { Mail, MapPin, Phone, User } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ORGANIZATION_CONFIG } from '../config/organization';
import { useResponsiveWidth } from '../hooks/useResponsiveWidth';
import { useTheme } from '../theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../theme/tokens';
import { BrandLogo } from './BrandLogo';

export function WebFooter({ flushTop = false }: { flushTop?: boolean }) {
  const { t } = useTranslation();
  const { colors, typography } = useTheme();
  const width = useResponsiveWidth(1200);
  const router = useRouter();
  const isWide = width >= 900;

  const go = (href: Href) => router.push(href);

  return (
    <View
      style={[
        styles.outer,
        {
          backgroundColor: colors.footerBg,
          borderTopColor: flushTop ? '#19283B' : colors.borderHairline,
          marginTop: flushTop ? 0 : spacing.section,
        },
      ]}
    >
      <View style={styles.inner}>
        <View style={[styles.grid, isWide ? styles.gridRow : styles.gridCol]}>
          <View style={[styles.brandCol, isWide ? { flex: 1.4 } : undefined]}>
            <BrandLogo variant="dark" size={34} />
            <Text style={[typography.bodyCompact, { color: colors.footerMuted, marginTop: 12, lineHeight: 22, fontFamily: fontFamilies.sans }]}>
              {t('footer.mission')}
            </Text>
            <View style={styles.addressBlock}>
              <View style={styles.metaRow}>
                <User size={14} color={colors.footerMuted} />
                <Text style={[typography.caption, { color: colors.footerMuted, fontFamily: fontFamilies.sans }]}>
                  {t('contact.founderTitle')}: {ORGANIZATION_CONFIG.founderName}
                </Text>
              </View>
              <View style={styles.metaRow}>
                <MapPin size={14} color={colors.footerMuted} />
                <Text style={[typography.caption, { color: colors.footerMuted, flex: 1, fontFamily: fontFamilies.sans }]}>
                  {ORGANIZATION_CONFIG.officeAddress}
                </Text>
              </View>
              <View style={styles.metaRow}>
                <Mail size={14} color={colors.footerMuted} />
                <Text style={[typography.caption, { color: colors.footerMuted, fontFamily: fontFamilies.sans }]}>
                  {ORGANIZATION_CONFIG.supportEmail}
                </Text>
              </View>
              <View style={styles.metaRow}>
                <Phone size={14} color={colors.footerMuted} />
                <Text style={[typography.caption, { color: colors.footerMuted, fontFamily: fontFamilies.sans }]}>
                  {ORGANIZATION_CONFIG.contactNumber}
                </Text>
              </View>
            </View>
          </View>

          <View style={[styles.linkCol, isWide ? styles.linkColWide : undefined]}>
            <Text style={[typography.label, styles.colHeading, { color: colors.footerText }]}>
              {t('footer.productCol')}
            </Text>
            <FooterLink label={t('footer.citizenPortal')} onPress={() => go('/citizen')} muted={colors.footerMuted} />
            <FooterLink label={t('footer.authorityConsole')} onPress={() => go('/authority')} muted={colors.footerMuted} />
            <FooterLink label={t('footer.workerPortal')} onPress={() => go('/worker')} muted={colors.footerMuted} />
            <FooterLink label={t('footer.publicTracker')} onPress={() => go('/track')} muted={colors.footerMuted} />
            <FooterLink label={t('nav.map')} onPress={() => go('/(tabs)/map')} muted={colors.footerMuted} />
          </View>

          <View style={[styles.linkCol, isWide ? styles.linkColWide : undefined]}>
            <Text style={[typography.label, styles.colHeading, { color: colors.footerText }]}>
              {t('footer.companyCol')}
            </Text>
            <FooterLink label={t('footer.aboutUs')} onPress={() => go('/about')} muted={colors.footerMuted} />
            <FooterLink label={t('footer.founders')} onPress={() => go('/founders')} muted={colors.footerMuted} />
            <FooterLink label={t('footer.contactUs')} onPress={() => go('/contact')} muted={colors.footerMuted} />
            <FooterLink label={t('footer.feedback')} onPress={() => go('/feedback')} muted={colors.footerMuted} />
          </View>

          <View style={[styles.linkCol, isWide ? styles.linkColWide : undefined]}>
            <Text style={[typography.label, styles.colHeading, { color: colors.footerText }]}>
              {t('footer.supportCol')}
            </Text>
            <FooterLink label={t('footer.supportCenter')} onPress={() => go('/support')} muted={colors.footerMuted} />
            <FooterLink label={t('footer.helpSupport')} onPress={() => go('/help')} muted={colors.footerMuted} />
            <FooterLink label={t('footer.faq')} onPress={() => go('/faq')} muted={colors.footerMuted} />
            <FooterLink label={t('footer.privacyPolicy')} onPress={() => go('/privacy')} muted={colors.footerMuted} />
            <FooterLink label={t('footer.termsConditions')} onPress={() => go('/terms')} muted={colors.footerMuted} />
            <FooterLink label={t('footer.privacySettings')} onPress={() => go('/privacy-settings')} muted={colors.footerMuted} />
            <FooterLink label={t('footer.accessibility')} onPress={() => go('/accessibility')} muted={colors.footerMuted} />
          </View>
        </View>

        <View style={[styles.bottomBar, { borderTopColor: 'rgba(148, 163, 184, 0.2)' }]}>
          <Text style={[typography.caption, { color: colors.footerMuted, fontFamily: fontFamilies.sans, flexShrink: 1 }]}>
            © {new Date().getFullYear()} {t('footer.copyright')}
          </Text>
          <View style={styles.socialRow}>
            {ORGANIZATION_CONFIG.socialLinks
              .filter((s) => !s.isPlaceholder)
              .map((s) => (
                <View key={s.key} style={styles.socialChip}>
                  <Text style={[typography.caption, { color: colors.footerMuted, fontFamily: fontFamilies.sans }]}>
                    {s.label}: {s.handle}
                  </Text>
                </View>
              ))}
          </View>
        </View>
      </View>
    </View>
  );
}

function FooterLink({
  label,
  onPress,
  muted,
}: {
  label: string;
  onPress: () => void;
  muted: string;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" style={styles.linkBtn}>
      <Text style={{ color: muted, fontSize: 13.5, lineHeight: 20, fontFamily: fontFamilies.sans }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  outer: {
    borderTopWidth: 1,
    marginTop: spacing.section,
    paddingTop: spacing.xxxl,
    paddingBottom: 80,
    paddingHorizontal: spacing.lg,
  },
  inner: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    gap: spacing.xxl,
  },
  grid: {
    gap: spacing.xxl,
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  gridCol: {
    flexDirection: 'column',
  },
  brandCol: {
    maxWidth: 340,
  },
  addressBlock: {
    marginTop: spacing.lg,
    gap: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  linkCol: {
    gap: 8,
  },
  linkColWide: {
    flex: 1,
  },
  colHeading: {
    marginBottom: 4,
    fontFamily: fontFamilies.sans,
  },
  linkBtn: {
    minHeight: 28,
    justifyContent: 'center',
  },
  bottomBar: {
    borderTopWidth: 1,
    paddingTop: spacing.lg,
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
  socialRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    maxWidth: '100%',
    gap: 8,
  },
  socialChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.sm,
    backgroundColor: 'rgba(148, 163, 184, 0.12)',
  },
});
