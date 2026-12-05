import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Mail, MapPin, Phone, User } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppShell } from '../src/components/AppShell';
import { BrandLogo } from '../src/components/BrandLogo';
import { NoticeBanner } from '../src/components/CivicBadges';
import { ORGANIZATION_CONFIG } from '../src/config/organization';
import { useResponsiveWidth } from '../src/hooks/useResponsiveWidth';
import { useTheme } from '../src/theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../src/theme/tokens';

export default function FoundersScreen() {
  const { t } = useTranslation();
  const { colors, typography } = useTheme();
  const width = useResponsiveWidth(1200);
  const isWide = width >= 780;

  return (
    <AppShell maxWidth={960}>
      <View style={styles.root}>
        <View style={{ gap: 6 }}>
          <Text style={[typography.h1, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
            {t('founders.title')}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
            {t('founders.subtitle')}
          </Text>
        </View>

        {ORGANIZATION_CONFIG.founders.some((m) => m.isPlaceholder) ? (
          <NoticeBanner tone="warning" message={t('founders.placeholderBanner')} />
        ) : null}

        {ORGANIZATION_CONFIG.founders.map((member) => (
          <View
            key={member.id}
            style={[
              styles.spotlight,
              isWide ? styles.row : styles.col,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline },
            ]}
          >
            {/* Left Identity Plate */}
            <View
              style={[
                styles.identityPlate,
                isWide
                  ? { width: 250, borderRightWidth: 1, borderRightColor: colors.borderHairline }
                  : { borderBottomWidth: 1, borderBottomColor: colors.borderHairline },
                { backgroundColor: colors.bgSurfaceMuted },
              ]}
            >
              <View style={[styles.monogramCircle, { backgroundColor: colors.brandPrimary }]}>
                <Text style={[typography.h1, { color: colors.brandPrimaryText, fontFamily: fontFamilies.sans }]}>
                  {member.initials}
                </Text>
              </View>
              <BrandLogo size={26} showWordmark={false} />
              <Text style={[typography.caption, { color: colors.textMuted, textAlign: 'center', fontFamily: fontFamilies.sans }]}>
                {t('founders.photoPlaceholder')}
              </Text>
            </View>

            {/* Right Founder Dossier */}
            <View style={styles.dossier}>
              <View style={{ gap: 4 }}>
                <Text style={[typography.caption, { color: colors.accentAction, fontWeight: '700', fontFamily: fontFamilies.sans }]}>
                  {t('contact.founderTitle')}
                </Text>
                <Text style={[typography.display, { fontSize: 30, lineHeight: 36, color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                  {member.name}
                </Text>
                <Text style={[typography.label, { color: colors.brandPrimary, fontFamily: fontFamilies.sans }]}>
                  {member.designation}
                </Text>
              </View>

              <Text style={[typography.body, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                {member.bio}
              </Text>

              <View style={[styles.metaGrid, { borderTopColor: colors.borderHairline }]}>
                <View style={styles.metaRow}>
                  <User size={15} color={colors.brandPrimary} />
                  <Text style={[typography.bodyCompact, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                    {t('contact.founderTitle')}: {member.name}
                  </Text>
                </View>
                <View style={styles.metaRow}>
                  <MapPin size={15} color={colors.brandPrimary} />
                  <Text style={[typography.bodyCompact, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                    {member.location}
                  </Text>
                </View>
                <View style={styles.metaRow}>
                  <Mail size={15} color={colors.brandPrimary} />
                  <Text style={[typography.bodyCompact, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                    {ORGANIZATION_CONFIG.supportEmail}
                  </Text>
                </View>
                <View style={styles.metaRow}>
                  <Phone size={15} color={colors.brandPrimary} />
                  <Text style={[typography.bodyCompact, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                    {ORGANIZATION_CONFIG.contactNumber}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        ))}
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.lg },
  spotlight: {
    borderRadius: radius.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: { flexDirection: 'row' },
  col: { flexDirection: 'column' },
  identityPlate: {
    padding: spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  monogramCircle: {
    width: 84,
    height: 84,
    borderRadius: 99,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dossier: {
    flex: 1,
    padding: spacing.xxl,
    gap: spacing.lg,
  },
  metaGrid: {
    borderTopWidth: 1,
    paddingTop: spacing.md,
    gap: 10,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
});
