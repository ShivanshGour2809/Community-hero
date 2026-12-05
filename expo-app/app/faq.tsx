import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppShell } from '../src/components/AppShell';
import { SectionCard } from '../src/components/CivicBadges';
import { useTheme } from '../src/theme/ThemeContext';
import { fontFamilies, spacing } from '../src/theme/tokens';

export default function FaqScreen() {
  const { t } = useTranslation();
  const { colors, typography } = useTheme();
  const [openIdx, setOpenIdx] = useState<number>(0);

  const items = [
    { q: t('faq.q1'), a: t('faq.a1') },
    { q: t('faq.q2'), a: t('faq.a2') },
    { q: t('faq.q3'), a: t('faq.a3') },
    { q: t('faq.q4'), a: t('faq.a4') },
    { q: t('faq.q5'), a: t('faq.a5') },
  ];

  return (
    <AppShell maxWidth={840}>
      <View style={styles.root}>
        <View style={{ gap: 4 }}>
          <Text style={[typography.h1, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
            {t('faq.title')}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
            {t('faq.subtitle')}
          </Text>
        </View>

        <View style={styles.list}>
          {items.map((item, idx) => {
            const expanded = openIdx === idx;
            return (
              <SectionCard key={item.q} style={styles.card}>
                <Pressable
                  onPress={() => setOpenIdx(expanded ? -1 : idx)}
                  accessibilityRole="button"
                  accessibilityState={{ expanded }}
                  style={styles.qRow}
                >
                  <Text style={[typography.h3, { color: colors.textPrimary, flex: 1, fontFamily: fontFamilies.sans }]}>
                    {item.q}
                  </Text>
                  {expanded ? (
                    <ChevronUp size={18} color={colors.brandPrimary} />
                  ) : (
                    <ChevronDown size={18} color={colors.textMuted} />
                  )}
                </Pressable>
                {expanded ? (
                  <Text style={[typography.bodyCompact, { color: colors.textSecondary, marginTop: 8, fontFamily: fontFamilies.sans }]}>
                    {item.a}
                  </Text>
                ) : null}
              </SectionCard>
            );
          })}
        </View>
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.lg },
  list: { gap: spacing.md },
  card: { gap: 4 },
  qRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 36,
  },
});
