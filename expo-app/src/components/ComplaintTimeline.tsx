import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../theme/tokens';
import { StatusHistoryEntry } from '../types/civic';
import { StatusBadge } from './CivicBadges';

export function ComplaintTimeline({ history }: { history: StatusHistoryEntry[] }) {
  const { colors, typography } = useTheme();

  if (!history || history.length === 0) return null;

  return (
    <View style={styles.list}>
      {history.map((entry, idx) => {
        const isLast = idx === history.length - 1;
        return (
          <View key={entry.historyId || `${entry.timestamp}-${idx}`} style={styles.row}>
            <View style={styles.rail}>
              <View style={[styles.dot, { backgroundColor: colors.brandPrimary }]} />
              {!isLast ? (
                <View style={[styles.line, { backgroundColor: colors.borderHairline }]} />
              ) : null}
            </View>
            <View
              style={[
                styles.content,
                { borderColor: colors.borderHairline, backgroundColor: colors.bgSurfaceMuted },
              ]}
            >
              <View style={styles.topRow}>
                <StatusBadge status={entry.newStatus || entry.status || 'Submitted'} />
                <Text
                  style={[
                    typography.caption,
                    { color: colors.textMuted, fontFamily: fontFamilies.sans, fontVariant: ['tabular-nums'] },
                  ]}
                >
                  {new Date(entry.timestamp).toLocaleString()}
                </Text>
              </View>
              {entry.note ? (
                <Text style={[typography.bodyCompact, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                  {entry.note}
                </Text>
              ) : null}
              <Text style={[typography.caption, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                {entry.updatedByRole || entry.updaterRole || ''}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  rail: {
    alignItems: 'center',
    width: 16,
    paddingTop: 14,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 99,
  },
  line: {
    width: 2,
    flex: 1,
    marginTop: 4,
  },
  content: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 6,
  },
  topRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
