import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  Wrench,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useResponsiveWidth } from '../hooks/useResponsiveWidth';
import { useTheme } from '../theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../theme/tokens';

/**
 * Renders the end-to-end civic accountability sequence:
 * Report Issue -> AI Analysis -> Authority Assignment -> Resolution -> Citizen Verification
 */
export function WorkflowStepper() {
  const { t } = useTranslation();
  const { colors, typography } = useTheme();
  const width = useResponsiveWidth(1200);
  const isHorizontal = width >= 920;

  const stages = [
    {
      num: '01',
      title: t('workflow.s1Title'),
      actor: t('workflow.s1Actor'),
      desc: t('workflow.s1Desc'),
      accent: colors.accentAction,
      tint: colors.accentActionBg,
      Icon: Camera,
    },
    {
      num: '02',
      title: t('workflow.s2Title'),
      actor: t('workflow.s2Actor'),
      desc: t('workflow.s2Desc'),
      accent: colors.brandSecondary,
      tint: colors.statusInfoBg,
      Icon: Cpu,
    },
    {
      num: '03',
      title: t('workflow.s3Title'),
      actor: t('workflow.s3Actor'),
      desc: t('workflow.s3Desc'),
      accent: colors.brandSecondary,
      tint: colors.statusInfoBg,
      Icon: ClipboardCheck,
    },
    {
      num: '04',
      title: t('workflow.s4Title'),
      actor: t('workflow.s4Actor'),
      desc: t('workflow.s4Desc'),
      accent: colors.statusWarning,
      tint: colors.statusWarningBg,
      Icon: Wrench,
    },
    {
      num: '05',
      title: t('workflow.s5Title'),
      actor: t('workflow.s5Actor'),
      desc: t('workflow.s5Desc'),
      accent: colors.brandPrimary,
      tint: colors.bgSurfaceTint,
      Icon: CheckCircle2,
    },
  ];

  return (
    <View style={[styles.container, isHorizontal ? styles.row : styles.col]}>
      {stages.map((stage, idx) => {
        const Icon = stage.Icon;
        const showConnector = idx < stages.length - 1;
        return (
          <React.Fragment key={stage.num}>
            <View
              style={[
                styles.stageItem,
                isHorizontal ? { flex: 1 } : styles.stageMobileRow,
                {
                  backgroundColor: colors.bgSurface,
                  borderColor: colors.borderHairline,
                },
              ]}
            >
              <View style={styles.stageTop}>
                <View style={[styles.iconCircle, { backgroundColor: stage.tint, borderColor: colors.borderHairline }]}>
                  <Icon size={18} color={stage.accent} />
                </View>
                <View style={[styles.numChip, { backgroundColor: colors.bgSurfaceMuted }]}>
                  <Text
                    style={[
                      typography.caption,
                      { color: colors.textSecondary, fontFamily: fontFamilies.mono, fontVariant: ['tabular-nums'] },
                    ]}
                  >
                    {stage.num}
                  </Text>
                </View>
              </View>

              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[typography.label, { color: stage.accent, fontFamily: fontFamilies.sans }]}>
                  {stage.actor}
                </Text>
                <Text
                  style={[
                    typography.h3,
                    {
                      fontSize: 15.5,
                      lineHeight: 22,
                      color: colors.textPrimary,
                      fontFamily: fontFamilies.sans,
                      minHeight: isHorizontal ? 44 : undefined,
                    },
                  ]}
                >
                  {stage.title}
                </Text>
                <Text style={[typography.bodyCompact, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                  {stage.desc}
                </Text>
              </View>
            </View>

            {showConnector && isHorizontal ? (
              <View style={styles.connectorWrap}>
                <ArrowRight size={15} color={colors.textMuted} />
              </View>
            ) : null}
          </React.Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  col: {
    flexDirection: 'column',
    gap: spacing.md,
  },
  stageItem: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.md,
  },
  stageMobileRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  stageTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  connectorWrap: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 2,
    gap: 2,
  },
  connectorLine: {
    width: 10,
    height: 1,
  },
});
