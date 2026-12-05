import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowRight, Code2, Layers, Mail, MapPin, Phone } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ORGANIZATION_CONFIG } from '../config/organization';
import { useResponsiveWidth } from '../hooks/useResponsiveWidth';
import { useTheme } from '../theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../theme/tokens';

/**
 * Editorial Sandstone & Civic Navy founder charter section introducing
 * Shivansh Gour, Community Hero's civic accountability thesis, and verified contacts.
 */
export function FounderShowcaseBand() {
  const { t } = useTranslation();
  const { colors, mode, typography } = useTheme();
  const router = useRouter();
  const width = useResponsiveWidth(1200);
  const isWide = width >= 920;
  const isDark = mode === 'dark';

  const dossierBg = isDark ? '#0F1A2C' : '#1B365D';
  const dossierBorder = isDark ? '#233654' : '#264775';
  const dossierRowBg = isDark ? '#14233B' : '#162D4E';

  const stackItems = t('founderBand.stackVal')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <View
      style={[
        styles.outer,
        {
          backgroundColor: colors.bgSurfaceMuted,
          borderTopColor: colors.borderHairline,
        },
      ]}
    >
      <View style={[styles.inner, isWide ? styles.rowSplit : styles.colStack]}>
        {/* Left: Institutional Civic Navy Founder Dossier Card */}
        <View
          style={[
            styles.dossierCard,
            isWide ? { flex: 0.94 } : undefined,
            { backgroundColor: dossierBg, borderColor: dossierBorder },
          ]}
        >
          <View style={[styles.dossierHeader, { borderBottomColor: dossierBorder }]}>
            <View style={[styles.monogramTile, { backgroundColor: colors.brandPrimary }]}>
              <Text style={styles.monogramText}>SG</Text>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.founderName}>{ORGANIZATION_CONFIG.founderName}</Text>
              <Text style={styles.founderRole}>{t('founderBand.role')}</Text>
              <View style={styles.locationRow}>
                <MapPin size={12} color="#8ED9B4" />
                <Text style={styles.founderLoc}>{t('founderBand.location')}</Text>
              </View>
            </View>
          </View>

          <View style={styles.directoryList}>
            <Pressable
              onPress={() =>
                Linking.openURL(`mailto:${ORGANIZATION_CONFIG.supportEmail}`).catch(() => {})
              }
              style={[styles.directoryRow, { backgroundColor: dossierRowBg, borderColor: dossierBorder }]}
            >
              <Mail size={15} color="#8ED9B4" />
              <Text style={styles.directoryLabel}>{t('founderBand.emailLabel')}</Text>
              <Text style={styles.directoryVal} numberOfLines={1}>
                {ORGANIZATION_CONFIG.supportEmail}
              </Text>
            </Pressable>

            <Pressable
              onPress={() =>
                Linking.openURL(`tel:${ORGANIZATION_CONFIG.contactNumber}`).catch(() => {})
              }
              style={[styles.directoryRow, { backgroundColor: dossierRowBg, borderColor: dossierBorder }]}
            >
              <Phone size={15} color="#8ED9B4" />
              <Text style={styles.directoryLabel}>{t('founderBand.phoneLabel')}</Text>
              <Text style={[styles.directoryVal, { fontFamily: fontFamilies.mono }]}>
                +91 {ORGANIZATION_CONFIG.contactNumber}
              </Text>
            </Pressable>

            <Pressable
              onPress={() =>
                Linking.openURL('https://github.com/ShivanshGour2809/Community-hero').catch(() => {})
              }
              style={[styles.directoryRow, { backgroundColor: dossierRowBg, borderColor: dossierBorder }]}
            >
              <Code2 size={15} color="#8ED9B4" />
              <Text style={styles.directoryLabel}>{t('founderBand.githubLabel')}</Text>
              <Text style={[styles.directoryVal, { fontFamily: fontFamilies.mono }]} numberOfLines={1}>
                ShivanshGour2809/Community-hero
              </Text>
            </Pressable>
          </View>

          <View style={styles.stackBlock}>
            <View style={styles.stackTitleRow}>
              <Layers size={13} color="#A6B9D1" />
              <Text style={styles.stackHeading}>{t('founderBand.stackLabel')}</Text>
            </View>
            <View style={styles.stackPillsWrap}>
              {stackItems.map((item) => (
                <View
                  key={item}
                  style={[styles.stackPill, { backgroundColor: dossierRowBg, borderColor: dossierBorder }]}
                >
                  <Text style={styles.stackPillText}>{item}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={[styles.cardLinksRow, { borderTopColor: dossierBorder }]}>
            <Pressable onPress={() => router.push('/founders')} style={styles.cardLinkBtn}>
              <Text style={styles.cardLinkText}>{t('founderBand.readStory')}</Text>
              <ArrowRight size={13} color="#C7D7E9" />
            </Pressable>
            <Pressable onPress={() => router.push('/contact')} style={styles.cardLinkBtn}>
              <Text style={styles.cardLinkAccent}>{t('founderBand.sendMessage')}</Text>
              <ArrowRight size={13} color="#8ED9B4" />
            </Pressable>
          </View>
        </View>

        {/* Right: Warm Ivory Editorial Mission & Direct Civic Actions */}
        <View style={[styles.editorialCol, isWide ? { flex: 1.06 } : undefined]}>
          <Text
            accessibilityRole="header"
            style={[typography.h1, { color: colors.textPrimary, lineHeight: 38 }]}
          >
            {t('founderBand.heading')}
          </Text>

          <Text
            style={[
              typography.body,
              { color: colors.textSecondary, fontFamily: fontFamilies.sans, lineHeight: 26 },
            ]}
          >
            {t('founderBand.body')}
          </Text>

          <View style={styles.highlightsRow}>
            <View
              style={[
                styles.highlightChip,
                { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline },
              ]}
            >
              <Text style={[typography.label, { color: colors.brandPrimary, fontFamily: fontFamilies.sans }]}>
                {t('home.safeguard1Title')}
              </Text>
            </View>
            <View
              style={[
                styles.highlightChip,
                { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline },
              ]}
            >
              <Text style={[typography.label, { color: colors.brandSecondary, fontFamily: fontFamilies.sans }]}>
                {t('home.safeguard2Title')}
              </Text>
            </View>
          </View>

          <View style={styles.ctaRow}>
            <Pressable
              onPress={() => router.push('/(tabs)/report')}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.primaryBtn,
                { backgroundColor: pressed ? colors.brandPrimaryPressed : colors.brandPrimary },
              ]}
            >
              <Text style={[typography.label, { color: '#FFFDF9', fontFamily: fontFamilies.sans }]}>
                {t('founderBand.ctaPrimary')}
              </Text>
              <ArrowRight size={15} color="#FFFDF9" />
            </Pressable>

            <Pressable
              onPress={() => router.push('/contact')}
              accessibilityRole="button"
              style={[
                styles.secondaryBtn,
                { backgroundColor: colors.bgSurface, borderColor: colors.borderStrong },
              ]}
            >
              <Mail size={15} color={colors.brandSecondary} />
              <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                {t('founderBand.ctaSecondary')}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    width: '100%',
    borderTopWidth: 1,
    paddingVertical: 56,
    paddingHorizontal: spacing.xl,
  },
  inner: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    gap: 32,
  },
  rowSplit: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colStack: {
    flexDirection: 'column',
  },
  dossierCard: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: 22,
    gap: 16,
  },
  dossierHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  monogramTile: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monogramText: {
    color: '#FFFDF9',
    fontSize: 20,
    fontWeight: '700',
    fontFamily: fontFamilies.display,
  },
  founderName: {
    color: '#FFFDF9',
    fontSize: 19,
    fontWeight: '700',
    fontFamily: fontFamilies.display,
  },
  founderRole: {
    color: '#B6C9DF',
    fontSize: 13,
    fontWeight: '600',
    fontFamily: fontFamilies.sans,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  founderLoc: {
    color: '#8ED9B4',
    fontSize: 12,
    fontWeight: '600',
    fontFamily: fontFamilies.sans,
  },
  directoryList: {
    gap: 8,
  },
  directoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  directoryLabel: {
    color: '#9EB3CC',
    fontSize: 12,
    fontWeight: '600',
    fontFamily: fontFamilies.sans,
    minWidth: 74,
  },
  directoryVal: {
    flex: 1,
    color: '#F4F7FA',
    fontSize: 13,
    fontWeight: '600',
    fontFamily: fontFamilies.sans,
  },
  stackBlock: {
    gap: 8,
  },
  stackTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stackHeading: {
    color: '#A6B9D1',
    fontSize: 12,
    fontWeight: '600',
    fontFamily: fontFamilies.sans,
  },
  stackPillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  stackPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  stackPillText: {
    color: '#DFEAFA',
    fontSize: 11,
    fontWeight: '600',
    fontFamily: fontFamilies.mono,
  },
  cardLinksRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  cardLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  cardLinkText: {
    color: '#C7D7E9',
    fontSize: 13,
    fontWeight: '600',
    fontFamily: fontFamilies.sans,
  },
  cardLinkAccent: {
    color: '#8ED9B4',
    fontSize: 13,
    fontWeight: '600',
    fontFamily: fontFamilies.sans,
  },
  editorialCol: {
    gap: 18,
  },
  highlightsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  highlightChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  ctaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingTop: 4,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: radius.md,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: radius.md,
    borderWidth: 1,
  },
});
