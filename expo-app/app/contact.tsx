import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Clock, Globe, Mail, MapPin, Phone, User } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppShell } from '../src/components/AppShell';
import { InquiryFormCard } from '../src/components/InquiryFormCard';
import { ORGANIZATION_CONFIG } from '../src/config/organization';
import { useResponsiveWidth } from '../src/hooks/useResponsiveWidth';
import { useTheme } from '../src/theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../src/theme/tokens';

export default function ContactScreen() {
  const { t } = useTranslation();
  const { colors, typography } = useTheme();
  const width = useResponsiveWidth(1200);
  const isWide = width >= 820;

  return (
    <AppShell maxWidth={1020}>
      <View style={styles.root}>
        <View style={{ gap: 6 }}>
          <Text style={[typography.h1, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
            {t('contact.title')}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
            {t('contact.subtitle')}
          </Text>
        </View>

        <View style={[styles.layout, isWide ? styles.row : styles.col]}>
          {/* Left Deep Navy Official Directory */}
          <View
            style={[
              styles.navyDirectory,
              isWide ? { flex: 0.95 } : undefined,
              { backgroundColor: colors.brandSecondary },
            ]}
          >
            <Text style={[typography.h2, { color: '#FFFDF9', fontFamily: fontFamilies.sans }]}>
              {t('contact.detailsTitle')}
            </Text>

            <DetailItem
              Icon={User}
              label={t('contact.founderTitle')}
              value={ORGANIZATION_CONFIG.founderName}
            />
            <DetailItem
              Icon={Mail}
              label={t('contact.emailTitle')}
              value={ORGANIZATION_CONFIG.supportEmail}
            />
            <DetailItem
              Icon={Phone}
              label={t('contact.phoneTitle')}
              value={ORGANIZATION_CONFIG.contactNumber}
            />
            <DetailItem
              Icon={MapPin}
              label={t('contact.addressTitle')}
              value={ORGANIZATION_CONFIG.officeAddress}
            />
            <DetailItem
              Icon={Clock}
              label={t('contact.hoursTitle')}
              value={ORGANIZATION_CONFIG.supportHours}
            />

            <View style={[styles.socialBlock, { borderTopColor: 'rgba(255,253,249,0.18)' }]}>
              <Text style={[typography.label, { color: '#FFFDF9', fontFamily: fontFamilies.sans }]}>
                {t('contact.socialTitle')}
              </Text>
              {ORGANIZATION_CONFIG.socialLinks.map((s) => (
                <View key={s.key} style={styles.socialLine}>
                  <Globe size={14} color="#E06D37" />
                  <Text style={[typography.bodyCompact, { color: '#D1DCE8', fontFamily: fontFamilies.sans }]}>
                    {s.label}: {s.handle}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          <View style={isWide ? { flex: 1.35 } : undefined}>
            <InquiryFormCard
              category="contact"
              title={t('contact.formTitle')}
              submitLabel={t('contact.submitBtn')}
              successTemplateKey="contact.successMsg"
            />
          </View>
        </View>
      </View>
    </AppShell>
  );
}

function DetailItem({
  Icon,
  label,
  value,
}: {
  Icon: React.ComponentType<{ size?: number; color?: string }>;
  label: string;
  value: string;
}) {
  const { typography } = useTheme();
  return (
    <View style={styles.detailRow}>
      <Icon size={18} color="#E06D37" />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[typography.caption, { color: '#B3C0CF', fontFamily: fontFamilies.sans }]}>
          {label}
        </Text>
        <Text style={[typography.bodyCompact, { color: '#FFFDF9', fontFamily: fontFamilies.sans }]}>
          {value}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.xl },
  layout: { gap: spacing.xl },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  col: { flexDirection: 'column' },
  navyDirectory: {
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  detailRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  socialBlock: {
    borderTopWidth: 1,
    gap: 8,
    paddingTop: spacing.md,
  },
  socialLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
