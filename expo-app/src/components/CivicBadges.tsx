import React from 'react';
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  RefreshCw,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../theme/tokens';

export function StatusBadge({ status }: { status: string }) {
  const { colors, typography } = useTheme();
  const { t } = useTranslation();

  let bg = colors.statusInfoBg;
  let border = colors.statusInfoBorder;
  let text = colors.statusInfo;
  let Icon = Clock;

  if (status === 'Resolved') {
    bg = colors.accentVerifiedBg;
    border = colors.accentVerifiedBorder;
    text = colors.accentVerified;
    Icon = CheckCircle2;
  } else if (status === 'Rejected') {
    bg = colors.statusDangerBg;
    border = colors.statusDangerBorder;
    text = colors.statusDanger;
    Icon = AlertCircle;
  } else if (status === 'Assigned' || status === 'In Progress' || status === 'Under Review') {
    bg = colors.statusWarningBg;
    border = colors.statusWarningBorder;
    text = colors.statusWarning;
  }

  return (
    <View style={[styles.badge, { backgroundColor: bg, borderColor: border }]}>
      <Icon size={13} color={text} />
      <Text style={[typography.caption, { color: text, fontWeight: '600', fontFamily: fontFamilies.sans }]}>
        {t(`statuses.${status}`, { defaultValue: status })}
      </Text>
    </View>
  );
}

export function SeverityBadge({ severity }: { severity: string }) {
  const { colors, typography } = useTheme();
  const { t } = useTranslation();

  let dotColor = colors.textMuted;
  let bg = colors.bgSurfaceMuted;
  let border = colors.borderHairline;
  let text = colors.textSecondary;

  if (severity === 'Critical') {
    dotColor = colors.statusDanger;
    bg = colors.statusDangerBg;
    border = colors.statusDangerBorder;
    text = colors.statusDanger;
  } else if (severity === 'High') {
    dotColor = colors.statusWarning;
    bg = colors.statusWarningBg;
    border = colors.statusWarningBorder;
    text = colors.statusWarning;
  } else if (severity === 'Medium') {
    dotColor = colors.statusInfo;
    bg = colors.statusInfoBg;
    border = colors.statusInfoBorder;
    text = colors.statusInfo;
  }

  return (
    <View style={[styles.badge, { backgroundColor: bg, borderColor: border }]}>
      <View style={[styles.dot, { backgroundColor: dotColor }]} />
      <Text style={[typography.caption, { color: text, fontWeight: '600', fontFamily: fontFamilies.sans }]}>
        {t(`severities.${severity}`, { defaultValue: severity })}
      </Text>
    </View>
  );
}

export function SectionCard({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.bgSurface,
          borderColor: colors.borderHairline,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function NoticeBanner({
  tone = 'info',
  title,
  message,
  style,
}: {
  tone?: 'info' | 'warning' | 'danger' | 'success';
  title?: string;
  message: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, typography } = useTheme();

  const palette = {
    info: {
      bg: colors.statusInfoBg,
      border: colors.statusInfoBorder,
      fg: colors.statusInfo,
      Icon: Info,
    },
    warning: {
      bg: colors.statusWarningBg,
      border: colors.statusWarningBorder,
      fg: colors.statusWarning,
      Icon: AlertTriangle,
    },
    danger: {
      bg: colors.statusDangerBg,
      border: colors.statusDangerBorder,
      fg: colors.statusDanger,
      Icon: AlertCircle,
    },
    success: {
      bg: colors.accentVerifiedBg,
      border: colors.accentVerifiedBorder,
      fg: colors.accentVerified,
      Icon: CheckCircle2,
    },
  }[tone];

  const Icon = palette.Icon;

  return (
    <View
      style={[
        styles.notice,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
        },
        style,
      ]}
    >
      <Icon size={18} color={palette.fg} style={{ marginTop: 2 }} />
      <View style={{ flex: 1, gap: 2 }}>
        {title ? (
          <Text style={[typography.label, { color: palette.fg, fontFamily: fontFamilies.sans }]}>
            {title}
          </Text>
        ) : null}
        <Text style={[typography.bodyCompact, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
          {message}
        </Text>
      </View>
    </View>
  );
}

export function StateMessage({
  type,
  title,
  message,
  actionLabel,
  onAction,
}: {
  type: 'loading' | 'empty' | 'error';
  title?: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { colors, typography } = useTheme();
  const { t } = useTranslation();

  return (
    <SectionCard style={styles.stateBox}>
      {type === 'loading' ? (
        <ActivityIndicator size="large" color={colors.brandPrimary} />
      ) : type === 'error' ? (
        <AlertCircle size={28} color={colors.statusDanger} />
      ) : (
        <Info size={28} color={colors.textMuted} />
      )}
      {title ? (
        <Text
          style={[
            typography.h3,
            { color: colors.textPrimary, textAlign: 'center', fontFamily: fontFamilies.sans },
          ]}
        >
          {title}
        </Text>
      ) : null}
      {message ? (
        <Text
          style={[
            typography.bodyCompact,
            { color: colors.textSecondary, textAlign: 'center', maxWidth: 420, fontFamily: fontFamilies.sans },
          ]}
        >
          {message}
        </Text>
      ) : null}
      {onAction ? (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.retryBtn,
            {
              backgroundColor: pressed ? colors.brandPrimaryPressed : colors.brandPrimary,
            },
          ]}
        >
          <RefreshCw size={15} color={colors.brandPrimaryText} />
          <Text style={[typography.label, { color: colors.brandPrimaryText, fontFamily: fontFamilies.sans }]}>
            {actionLabel || t('app.retry')}
          </Text>
        </Pressable>
      ) : null}
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 99,
  },
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.lg,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
  },
  stateBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: spacing.lg,
    minHeight: 44,
    borderRadius: radius.md,
    marginTop: spacing.xs,
  },
});
