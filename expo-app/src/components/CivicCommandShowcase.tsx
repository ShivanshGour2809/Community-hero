import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Clock,
  Cpu,
  FileText,
  GitMerge,
  MapPin,
  ShieldCheck,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useResponsiveWidth } from '../hooks/useResponsiveWidth';
import { useTheme } from '../theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../theme/tokens';
import { CivicComplaint } from '../types/civic';
import { SeverityBadge, StatusBadge } from './CivicBadges';

type InspectorTab = 'triage' | 'audit' | 'rti';
type FeedFilter = 'all' | 'active' | 'resolved';

interface CivicCommandShowcaseProps {
  complaints: CivicComplaint[];
}

/**
 * Interactive Civic Accountability Showcase pairing live ticket triage/audit/RTI
 * inspection with a filterable neighborhood dispatch table.
 */
export function CivicCommandShowcase({ complaints }: CivicCommandShowcaseProps) {
  const { t } = useTranslation();
  const { colors, typography } = useTheme();
  const router = useRouter();
  const width = useResponsiveWidth(1200);
  const isWide = width >= 920;

  const [feedFilter, setFeedFilter] = useState<FeedFilter>('all');
  const [selectedId, setSelectedId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<InspectorTab>('triage');
  const [simulateBreach, setSimulateBreach] = useState(false);

  const filteredComplaints = useMemo(() => {
    if (feedFilter === 'resolved') {
      return complaints.filter((c) => c.status === 'Resolved');
    }
    if (feedFilter === 'active') {
      return complaints.filter((c) => c.status !== 'Resolved' && c.status !== 'Rejected');
    }
    return complaints;
  }, [complaints, feedFilter]);

  useEffect(() => {
    if (filteredComplaints.length === 0) return;
    if (!filteredComplaints.some((c) => c.complaintId === selectedId)) {
      setSelectedId(filteredComplaints[0].complaintId);
    }
  }, [filteredComplaints, selectedId]);

  if (complaints.length === 0) {
    return null;
  }

  const activeTicket =
    filteredComplaints.find((c) => c.complaintId === selectedId) ||
    filteredComplaints[0] ||
    complaints[0];

  const isResolved = activeTicket.status === 'Resolved';
  const locText =
    activeTicket.address ||
    `${activeTicket.latitude.toFixed(4)}, ${activeTicket.longitude.toFixed(4)}`;

  const tabs: { key: InspectorTab; label: string; Icon: typeof Cpu }[] = [
    { key: 'triage', label: t('showcase.tabTriage'), Icon: Cpu },
    { key: 'audit', label: t('showcase.tabAudit'), Icon: CheckCircle2 },
    { key: 'rti', label: t('showcase.tabRti'), Icon: FileText },
  ];

  const filters: { key: FeedFilter; label: string }[] = [
    { key: 'all', label: t('showcase.filterAll') },
    { key: 'active', label: t('showcase.filterActive') },
    { key: 'resolved', label: t('showcase.filterResolved') },
  ];

  return (
    <View style={styles.sectionWrap}>
      <View style={styles.sectionHead}>
        <Text accessibilityRole="header" style={[typography.h1, { color: colors.textPrimary }]}>
          {t('showcase.commandTitle')}
        </Text>
        <Text
          style={[
            typography.body,
            { color: colors.textSecondary, fontFamily: fontFamilies.sans, maxWidth: 680 },
          ]}
        >
          {t('showcase.commandSubtitle')}
        </Text>
      </View>

      <View style={[styles.splitGrid, isWide ? styles.splitRow : styles.splitCol]}>
        {/* Left: Live Accountability Dossier */}
        <View
          style={[
            styles.dossierCard,
            isWide ? { flex: 1.15 } : undefined,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline },
          ]}
        >
          <View style={[styles.dossierHeader, { borderBottomColor: colors.borderHairline }]}>
            <View style={{ flex: 1, gap: 4 }}>
              <View style={styles.idRow}>
                <Text
                  style={[
                    typography.label,
                    {
                      color: colors.brandPrimary,
                      fontFamily: fontFamilies.mono,
                      fontVariant: ['tabular-nums'],
                    },
                  ]}
                >
                  {activeTicket.complaintId}
                </Text>
                <StatusBadge status={activeTicket.status} />
                <SeverityBadge severity={activeTicket.severity} />
              </View>
              <Text
                style={[typography.h3, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}
                numberOfLines={2}
              >
                {activeTicket.description}
              </Text>
              <View style={styles.metaRow}>
                <MapPin size={13} color={colors.textMuted} />
                <Text
                  style={[typography.caption, { color: colors.textMuted, fontFamily: fontFamilies.sans, flex: 1 }]}
                  numberOfLines={1}
                >
                  {locText}
                </Text>
              </View>
            </View>
          </View>

          {/* Inspector Tabs */}
          <View style={[styles.tabRow, { backgroundColor: colors.bgSurfaceMuted, borderColor: colors.borderHairline }]}>
            {tabs.map((tab) => {
              const Icon = tab.Icon;
              const selected = activeTab === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => setActiveTab(tab.key)}
                  accessibilityRole="button"
                  style={[
                    styles.tabBtn,
                    selected
                      ? { backgroundColor: colors.bgSurface, borderColor: colors.borderStrong }
                      : { borderColor: 'transparent' },
                  ]}
                >
                  <Icon size={14} color={selected ? colors.brandPrimary : colors.textSecondary} />
                  <Text
                    style={[
                      typography.caption,
                      {
                        color: selected ? colors.textPrimary : colors.textSecondary,
                        fontFamily: fontFamilies.sans,
                        fontWeight: selected ? '700' : '600',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Tab Body */}
          {activeTab === 'triage' ? (
            <View style={styles.tabBody}>
              <View style={[styles.kvRow, { borderBottomColor: colors.borderHairline }]}>
                <View style={styles.kvLabel}>
                  <Cpu size={15} color={colors.brandSecondary} />
                  <Text style={[typography.label, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                    {t('showcase.triageCategory')}
                  </Text>
                </View>
                <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                  {t(`categories.${activeTicket.category}`, { defaultValue: activeTicket.category })}
                </Text>
              </View>

              <View style={[styles.kvRow, { borderBottomColor: colors.borderHairline }]}>
                <View style={styles.kvLabel}>
                  <GitMerge size={15} color={colors.brandPrimary} />
                  <Text style={[typography.label, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                    {t('showcase.triageCluster')}
                  </Text>
                </View>
                <Text
                  style={[
                    typography.caption,
                    { color: colors.brandPrimary, fontFamily: fontFamilies.sans, flexShrink: 1, textAlign: 'right' },
                  ]}
                >
                  {t('showcase.triageClusterVal')}
                </Text>
              </View>

              <View style={styles.kvRowLast}>
                <View style={styles.kvLabel}>
                  <MapPin size={15} color={colors.accentAction} />
                  <Text style={[typography.label, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                    {t('showcase.triageCoords')}
                  </Text>
                </View>
                <Text
                  style={[
                    typography.caption,
                    { color: colors.textPrimary, fontFamily: fontFamilies.mono, fontVariant: ['tabular-nums'] },
                  ]}
                >
                  {activeTicket.latitude.toFixed(5)}, {activeTicket.longitude.toFixed(5)}
                </Text>
              </View>
            </View>
          ) : null}

          {activeTab === 'audit' ? (
            <View style={styles.tabBody}>
              <View style={[styles.auditStep, { backgroundColor: colors.bgSurfaceMuted, borderColor: colors.borderHairline }]}>
                <View style={styles.auditHead}>
                  <Camera size={16} color={colors.accentAction} />
                  <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                    {t('showcase.auditBeforeTitle')}
                  </Text>
                </View>
                <Text style={[typography.bodyCompact, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                  {t('showcase.auditBeforeDesc')}
                </Text>
              </View>

              <View
                style={[
                  styles.auditStep,
                  {
                    backgroundColor: isResolved ? colors.bgSurfaceTint : colors.bgSurfaceMuted,
                    borderColor: isResolved ? colors.accentVerifiedBorder : colors.borderHairline,
                  },
                ]}
              >
                <View style={styles.auditHead}>
                  <ShieldCheck size={16} color={isResolved ? colors.brandPrimary : colors.brandSecondary} />
                  <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                    {t('showcase.auditAfterTitle')}
                  </Text>
                </View>
                <Text style={[typography.bodyCompact, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                  {t('showcase.auditAfterDesc')}
                </Text>
              </View>
            </View>
          ) : null}

          {activeTab === 'rti' ? (
            <View style={styles.tabBody}>
              <View style={styles.slaToggleRow}>
                <Pressable
                  onPress={() => setSimulateBreach(false)}
                  style={[
                    styles.slaChip,
                    {
                      backgroundColor: !simulateBreach ? colors.bgSurfaceTint : colors.bgCanvas,
                      borderColor: !simulateBreach ? colors.brandPrimary : colors.borderHairline,
                    },
                  ]}
                >
                  <Clock size={13} color={!simulateBreach ? colors.brandPrimary : colors.textMuted} />
                  <Text
                    style={[
                      typography.caption,
                      { color: !simulateBreach ? colors.brandPrimary : colors.textSecondary, fontFamily: fontFamilies.sans },
                    ]}
                  >
                    {t('showcase.slaOnTrack')}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setSimulateBreach(true)}
                  style={[
                    styles.slaChip,
                    {
                      backgroundColor: simulateBreach ? colors.accentActionBg : colors.bgCanvas,
                      borderColor: simulateBreach ? colors.accentAction : colors.borderHairline,
                    },
                  ]}
                >
                  <FileText size={13} color={simulateBreach ? colors.accentAction : colors.textMuted} />
                  <Text
                    style={[
                      typography.caption,
                      { color: simulateBreach ? colors.accentAction : colors.textSecondary, fontFamily: fontFamilies.sans },
                    ]}
                  >
                    {t('showcase.slaBreached')}
                  </Text>
                </Pressable>
              </View>

              <View
                style={[
                  styles.rtiPaper,
                  {
                    backgroundColor: simulateBreach ? colors.accentActionBg : colors.bgSurfaceMuted,
                    borderColor: simulateBreach ? colors.accentActionBorder : colors.borderHairline,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.caption,
                    {
                      color: simulateBreach ? colors.accentAction : colors.brandSecondary,
                      fontFamily: fontFamilies.mono,
                    },
                  ]}
                >
                  {t('showcase.rtiPreviewHeader')}
                </Text>
                <Text style={[typography.bodyCompact, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                  {simulateBreach
                    ? t('showcase.rtiPreviewBreached', {
                        id: activeTicket.complaintId,
                        category: t(`categories.${activeTicket.category}`, { defaultValue: activeTicket.category }),
                        location: locText,
                      })
                    : t('showcase.rtiPreviewOnTrack')}
                </Text>
              </View>
            </View>
          ) : null}

          <View style={[styles.dossierFooter, { borderTopColor: colors.borderHairline }]}>
            <Pressable
              onPress={() => router.push(`/track?id=${encodeURIComponent(activeTicket.complaintId)}`)}
              style={[styles.trackFullBtn, { backgroundColor: colors.brandPrimary }]}
            >
              <Text style={[typography.label, { color: colors.brandPrimaryText, fontFamily: fontFamilies.sans }]}>
                {t('showcase.openFullTimeline')}
              </Text>
              <ArrowRight size={15} color={colors.brandPrimaryText} />
            </Pressable>
          </View>
        </View>

        {/* Right: Filterable Live Neighborhood Dispatch */}
        <View
          style={[
            styles.feedPanel,
            isWide ? { flex: 1 } : undefined,
            { backgroundColor: colors.bgSurfaceMuted, borderColor: colors.borderHairline },
          ]}
        >
          <View style={styles.feedTop}>
            <Text style={[typography.h3, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
              {t('showcase.feedTitle')}
            </Text>
            <View style={styles.filterPills}>
              {filters.map((f) => {
                const active = feedFilter === f.key;
                return (
                  <Pressable
                    key={f.key}
                    onPress={() => setFeedFilter(f.key)}
                    style={[
                      styles.filterPill,
                      {
                        backgroundColor: active ? colors.brandSecondary : colors.bgSurface,
                        borderColor: active ? colors.brandSecondary : colors.borderHairline,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.caption,
                        { color: active ? '#FFFDF9' : colors.textSecondary, fontFamily: fontFamilies.sans },
                      ]}
                    >
                      {f.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.feedRows}>
            {filteredComplaints.slice(0, 5).map((item) => {
              const isSelected = item.complaintId === activeTicket.complaintId;
              return (
                <Pressable
                  key={item.complaintId}
                  onPress={() => setSelectedId(item.complaintId)}
                  style={[
                    styles.feedRow,
                    {
                      backgroundColor: isSelected ? colors.bgSurfaceTint : colors.bgSurface,
                      borderColor: isSelected ? colors.brandPrimary : colors.borderHairline,
                    },
                  ]}
                >
                  <View style={{ flex: 1, gap: 3 }}>
                    <View style={styles.feedMeta}>
                      <Text
                        style={[
                          typography.caption,
                          { color: colors.brandPrimary, fontFamily: fontFamilies.mono, fontVariant: ['tabular-nums'] },
                        ]}
                      >
                        {item.complaintId}
                      </Text>
                      <Text style={[typography.caption, { color: colors.textMuted, fontFamily: fontFamilies.sans }]}>
                        · {t(`categories.${item.category}`, { defaultValue: item.category })}
                      </Text>
                    </View>
                    <Text
                      style={[typography.bodyCompact, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}
                      numberOfLines={1}
                    >
                      {item.description}
                    </Text>
                  </View>
                  <StatusBadge status={item.status} />
                </Pressable>
              );
            })}
          </View>

          <Pressable
            onPress={() => router.push('/(tabs)/map')}
            style={[styles.mapAllBtn, { backgroundColor: colors.bgSurface, borderColor: colors.borderStrong }]}
          >
            <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
              {t('app.viewAll')}
            </Text>
            <ArrowRight size={15} color={colors.brandPrimary} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionWrap: { gap: spacing.lg },
  sectionHead: { gap: 6 },
  splitGrid: { gap: spacing.lg, alignItems: 'stretch' },
  splitRow: { flexDirection: 'row' },
  splitCol: { flexDirection: 'column' },
  dossierCard: {
    borderWidth: 1,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
    justifyContent: 'space-between',
  },
  dossierHeader: {
    borderBottomWidth: 1,
    paddingBottom: spacing.md,
  },
  idRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  tabRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    padding: 4,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  tabBtn: {
    flex: 1,
    minWidth: 120,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  tabBody: {
    gap: spacing.sm,
    minHeight: 150,
    justifyContent: 'center',
  },
  kvRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  kvRowLast: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: 10,
  },
  kvLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  auditStep: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 4,
  },
  auditHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  slaToggleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  slaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  rtiPaper: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 6,
  },
  dossierFooter: {
    borderTopWidth: 1,
    paddingTop: spacing.md,
    alignItems: 'flex-start',
  },
  trackFullBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 42,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
  },
  feedPanel: {
    borderWidth: 1,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
    justifyContent: 'space-between',
  },
  feedTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  filterPills: {
    flexDirection: 'row',
    gap: 6,
  },
  filterPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  feedRows: {
    gap: spacing.sm,
  },
  feedRow: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  feedMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  mapAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 42,
    borderRadius: radius.md,
    borderWidth: 1,
  },
});
