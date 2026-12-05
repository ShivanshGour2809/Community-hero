import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Mail, MapPin, Phone, User } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppShell } from '../src/components/AppShell';
import { CivicPanorama } from '../src/components/CivicPanorama';
import { ORGANIZATION_CONFIG } from '../src/config/organization';
import { useResponsiveWidth } from '../src/hooks/useResponsiveWidth';
import { useTheme } from '../src/theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../src/theme/tokens';

export default function AboutScreen() {
  const { t } = useTranslation();
  const { colors, typography } = useTheme();
  const width = useResponsiveWidth(1200);
  const isWide = width >= 860;

  const pillars = [
    { num: '01', title: t('about.approach1Title'), body: t('about.approach1Body') },
    { num: '02', title: t('about.approach2Title'), body: t('about.approach2Body') },
    { num: '03', title: t('about.approach3Title'), body: t('about.approach3Body') },
  ];

  return (
    <AppShell maxWidth={1060}>
      <View style={styles.root}>
        <View style={{ gap: 6, maxWidth: 740 }}>
          <Text style={[typography.display, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
            {t('about.title')}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
            {t('about.subtitle')}
          </Text>
        </View>

        <CivicPanorama />

        {/* Two-column Civic Brief layout */}
        <View style={[styles.split, isWide ? styles.row : styles.col]}>
          {/* Left Institutional Ledger Sidebar */}
          <View
            style={[
              styles.charterBox,
              isWide ? { flex: 0.85 } : undefined,
              { backgroundColor: colors.brandSecondary },
            ]}
          >
            <Text style={[typography.h3, { color: '#FFFDF9', fontFamily: fontFamilies.sans }]}>
              {t('about.orgDetailsTitle')}
            </Text>
            <View style={styles.metaList}>
              <View style={styles.metaRow}>
                <User size={16} color="#E06D37" />
                <Text style={[typography.bodyCompact, { color: '#F4F2EC', fontFamily: fontFamilies.sans }]}>
                  {t('contact.founderTitle')}: {ORGANIZATION_CONFIG.founderName}
                </Text>
              </View>
              <View style={styles.metaRow}>
                <MapPin size={16} color="#E06D37" />
                <Text style={[typography.bodyCompact, { color: '#F4F2EC', fontFamily: fontFamilies.sans }]}>
                  {ORGANIZATION_CONFIG.officeAddress}
                </Text>
              </View>
              <View style={styles.metaRow}>
                <Mail size={16} color="#E06D37" />
                <Text style={[typography.bodyCompact, { color: '#F4F2EC', fontFamily: fontFamilies.sans }]}>
                  {ORGANIZATION_CONFIG.supportEmail}
                </Text>
              </View>
              <View style={styles.metaRow}>
                <Phone size={16} color="#E06D37" />
                <Text style={[typography.bodyCompact, { color: '#F4F2EC', fontFamily: fontFamilies.sans }]}>
                  {ORGANIZATION_CONFIG.contactNumber}
                </Text>
              </View>
            </View>
          </View>

          {/* Right Editorial Prose + Numbered Principles */}
          <View style={[styles.proseCol, isWide ? { flex: 1.4 } : undefined]}>
            <View style={[styles.proseSection, { borderBottomColor: colors.borderHairline }]}>
              <Text style={[typography.h2, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                {t('about.missionTitle')}
              </Text>
              <Text style={[typography.body, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                {t('about.missionBody')}
              </Text>
            </View>

            <View style={[styles.proseSection, { borderBottomColor: colors.borderHairline }]}>
              <Text style={[typography.h2, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                {t('about.whyTitle')}
              </Text>
              <Text style={[typography.body, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                {t('about.whyBody')}
              </Text>
            </View>

            <View style={styles.approachWrap}>
              <Text style={[typography.h2, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                {t('about.approachTitle')}
              </Text>
              {pillars.map((p) => (
                <View key={p.num} style={[styles.approachRow, { borderBottomColor: colors.borderHairline }]}>
                  <Text style={[typography.h3, { color: colors.brandPrimary, fontFamily: fontFamilies.mono, width: 34 }]}>
                    {p.num}
                  </Text>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={[typography.h3, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                      {p.title}
                    </Text>
                    <Text style={[typography.bodyCompact, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                      {p.body}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </View>
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.xxl },
  split: { gap: spacing.xxl },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  col: { flexDirection: 'column' },
  charterBox: {
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  metaList: { gap: 12 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  proseCol: { gap: spacing.xl },
  proseSection: {
    gap: spacing.sm,
    paddingBottom: spacing.lg,
    borderBottomWidth: 1,
  },
  approachWrap: { gap: spacing.sm },
  approachRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
});
