import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Bug, HelpCircle, KeyRound, LocateFixed, Mail, MapPin, Phone, User } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppShell } from '../src/components/AppShell';
import { SectionCard } from '../src/components/CivicBadges';
import { InquiryFormCard } from '../src/components/InquiryFormCard';
import { ORGANIZATION_CONFIG } from '../src/config/organization';
import { useResponsiveWidth } from '../src/hooks/useResponsiveWidth';
import { useTheme } from '../src/theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../src/theme/tokens';

export default function SupportCenterScreen() {
  const { t } = useTranslation();
  const { colors, typography } = useTheme();
  const width = useResponsiveWidth(1200);
  const router = useRouter();
  const isWide = width >= 820;

  const topics = [
    { title: t('support.topicAccount'), desc: t('support.topicAccountDesc'), Icon: KeyRound },
    { title: t('support.topicGps'), desc: t('support.topicGpsDesc'), Icon: LocateFixed },
    { title: t('support.topicBug'), desc: t('support.topicBugDesc'), Icon: Bug },
  ];

  return (
    <AppShell maxWidth={1020}>
      <View style={styles.root}>
        <View style={styles.headRow}>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={[typography.h1, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
              {t('support.title')}
            </Text>
            <Text style={[typography.body, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
              {t('support.subtitle')}
            </Text>
          </View>
          <View style={styles.quickLinks}>
            <Pressable
              onPress={() => router.push('/faq')}
              style={[styles.linkPill, { borderColor: colors.borderStrong, backgroundColor: colors.bgSurface }]}
            >
              <HelpCircle size={15} color={colors.brandPrimary} />
              <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                {t('footer.faq')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => router.push('/help')}
              style={[styles.linkPill, { borderColor: colors.borderStrong, backgroundColor: colors.bgSurface }]}
            >
              <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                {t('footer.helpSupport')}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.topicsGrid}>
          {topics.map((item) => {
            const Icon = item.Icon;
            return (
              <SectionCard key={item.title} style={styles.topicCard}>
                <Icon size={20} color={colors.brandPrimary} />
                <Text style={[typography.h3, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                  {item.title}
                </Text>
                <Text style={[typography.bodyCompact, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                  {item.desc}
                </Text>
              </SectionCard>
            );
          })}
        </View>

        <View style={[styles.layout, isWide ? styles.row : styles.col]}>
          <View style={isWide ? { flex: 1.3 } : undefined}>
            <InquiryFormCard
              category="support"
              title={t('support.formTitle')}
              submitLabel={t('support.submitBtn')}
              successTemplateKey="support.successMsg"
            />
          </View>
          <SectionCard style={[styles.deskCard, isWide ? { flex: 1 } : undefined]}>
            <Text style={[typography.h2, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
              {t('support.detailsTitle')}
            </Text>
            <View style={styles.metaRow}>
              <User size={17} color={colors.brandPrimary} />
              <Text style={[typography.bodyCompact, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                {t('contact.founderTitle')}: {ORGANIZATION_CONFIG.founderName}
              </Text>
            </View>
            <View style={styles.metaRow}>
              <Mail size={17} color={colors.brandPrimary} />
              <Text style={[typography.bodyCompact, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                {ORGANIZATION_CONFIG.supportEmail}
              </Text>
            </View>
            <View style={styles.metaRow}>
              <Phone size={17} color={colors.brandPrimary} />
              <Text style={[typography.bodyCompact, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                {ORGANIZATION_CONFIG.contactNumber}
              </Text>
            </View>
            <View style={styles.metaRow}>
              <MapPin size={17} color={colors.brandPrimary} />
              <Text style={[typography.bodyCompact, { color: colors.textPrimary, flex: 1, fontFamily: fontFamilies.sans }]}>
                {ORGANIZATION_CONFIG.supportAddress}
              </Text>
            </View>
          </SectionCard>
        </View>
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.lg },
  headRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  quickLinks: { flexDirection: 'row', gap: 8 },
  linkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  topicsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  topicCard: { flex: 1, minWidth: 230, gap: 8 },
  layout: { gap: spacing.xl },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  col: { flexDirection: 'column' },
  deskCard: { gap: spacing.md },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
