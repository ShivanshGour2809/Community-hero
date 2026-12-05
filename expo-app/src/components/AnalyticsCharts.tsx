import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../theme/tokens';
import { SectionCard } from './CivicBadges';

export interface ChartBucket {
  label: string;
  count: number;
  color: string;
}

export function HorizontalBreakdownChart({
  title,
  items,
}: {
  title: string;
  items: ChartBucket[];
}) {
  const { colors, typography } = useTheme();
  const maxVal = Math.max(1, ...items.map((i) => i.count));
  const total = items.reduce((sum, i) => sum + i.count, 0);

  return (
    <SectionCard style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={[typography.h3, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
          {title}
        </Text>
        <Text
          style={[
            typography.caption,
            {
              color: colors.textMuted,
              fontFamily: fontFamilies.sans,
              fontVariant: ['tabular-nums'],
            },
          ]}
        >
          {total}
        </Text>
      </View>

      <View style={styles.barsWrap}>
        {items.map((item) => {
          const pct = Math.max(item.count > 0 ? 6 : 0, Math.round((item.count / maxVal) * 100));
          return (
            <View key={item.label} style={styles.barRow}>
              <View style={styles.labelRow}>
                <Text
                  style={[typography.bodyCompact, { color: colors.textSecondary, flex: 1, fontFamily: fontFamilies.sans }]}
                  numberOfLines={1}
                >
                  {item.label}
                </Text>
                <Text
                  style={[
                    typography.label,
                    {
                      color: colors.textPrimary,
                      fontFamily: fontFamilies.sans,
                      fontVariant: ['tabular-nums'],
                    },
                  ]}
                >
                  {item.count}
                </Text>
              </View>
              <View style={[styles.track, { backgroundColor: colors.bgSurfaceMuted }]}>
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${pct}%`,
                      backgroundColor: item.color,
                    },
                  ]}
                />
              </View>
            </View>
          );
        })}
      </View>
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 260,
    gap: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  barsWrap: {
    gap: spacing.md,
  },
  barRow: {
    gap: 5,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  track: {
    height: 8,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.pill,
  },
});
