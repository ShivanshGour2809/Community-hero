import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppShell } from './AppShell';
import { NoticeBanner, SectionCard } from './CivicBadges';
import { ORGANIZATION_CONFIG } from '../config/organization';
import { useTheme } from '../theme/ThemeContext';
import { fontFamilies, spacing } from '../theme/tokens';

export interface ArticleSection {
  title: string;
  body: string;
}

export function DocumentArticle({
  title,
  subtitle,
  warningNotice,
  sections,
  showOrganizationFooter = false,
}: {
  title: string;
  subtitle: string;
  warningNotice?: string;
  sections: ArticleSection[];
  showOrganizationFooter?: boolean;
}) {
  const { colors, typography } = useTheme();

  return (
    <AppShell maxWidth={860}>
      <View style={styles.root}>
        <View style={{ gap: 4 }}>
          <Text style={[typography.h1, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
            {title}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
            {subtitle}
          </Text>
        </View>

        {warningNotice ? <NoticeBanner tone="warning" message={warningNotice} /> : null}

        <View style={styles.sections}>
          {sections.map((sec) => (
            <SectionCard key={sec.title} style={styles.card}>
              <Text style={[typography.h3, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                {sec.title}
              </Text>
              <Text style={[typography.bodyCompact, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                {sec.body}
              </Text>
            </SectionCard>
          ))}
        </View>

        {showOrganizationFooter ? (
          <SectionCard style={styles.card}>
            <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
              {ORGANIZATION_CONFIG.legalEntityName}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
              {ORGANIZATION_CONFIG.officeAddress} · {ORGANIZATION_CONFIG.grievanceEmail} · {ORGANIZATION_CONFIG.contactNumber}
            </Text>
          </SectionCard>
        ) : null}
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.lg },
  sections: { gap: spacing.md },
  card: { gap: 6 },
});
