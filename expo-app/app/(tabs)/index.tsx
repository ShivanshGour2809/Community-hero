import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowRight,
  Compass,
  Droplets,
  Hammer,
  Lightbulb,
  MapPin,
  Search,
  ShieldCheck,
  Trash2,
  Waves,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppShell } from '../../src/components/AppShell';
import { CivicMap } from '../../src/components/CivicMap';
import { complaintsToMarkers } from '../../src/components/mapHtml';
import { CivicPanorama } from '../../src/components/CivicPanorama';
import { CivicCommandShowcase } from '../../src/components/CivicCommandShowcase';
import { NoticeBanner } from '../../src/components/CivicBadges';
import { WorkflowStepper } from '../../src/components/WorkflowStepper';
import { useAuth } from '../../src/context/AuthContext';
import { useResponsiveWidth } from '../../src/hooks/useResponsiveWidth';
import { civicService } from '../../src/services/civicService';
import { useTheme } from '../../src/theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../../src/theme/tokens';
import { CivicComplaint, PublicStats } from '../../src/types/civic';

const QUICK_CATEGORIES = [
  { key: 'Roads', Icon: Hammer },
  { key: 'Streetlights', Icon: Lightbulb },
  { key: 'Garbage', Icon: Trash2 },
  { key: 'Water', Icon: Droplets },
  { key: 'Drainage', Icon: Waves },
] as const;

export default function HomeScreen() {
  const { t } = useTranslation();
  const { colors, typography } = useTheme();
  const { user } = useAuth();
  const width = useResponsiveWidth(1200);
  const router = useRouter();

  const isWide = width >= 920;
  const isCompactPhone = width < 480;
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [mapComplaints, setMapComplaints] = useState<CivicComplaint[]>([]);
  const [mapFilter, setMapFilter] = useState<string>('All');
  const [ticketQuery, setTicketQuery] = useState('');
  const [loadError, setLoadError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    setLoadError(false);
    try {
      const [sRes, mRes] = await Promise.all([
        civicService.getPublicStats(),
        civicService.getMapComplaints(),
      ]);
      setStats(sRes);
      setMapComplaints(mRes.complaints || []);
    } catch {
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const handleTrackSearch = () => {
    const clean = ticketQuery.trim();
    if (!clean) {
      router.push('/track');
      return;
    }
    router.push(`/track?id=${encodeURIComponent(clean)}`);
  };

  const visibleMapComplaints = useMemo(() => {
    if (mapFilter === 'All') return mapComplaints;
    return mapComplaints.filter((c) => c.category === mapFilter);
  }, [mapComplaints, mapFilter]);

  const mapCenter = visibleMapComplaints[0] || mapComplaints[0]
    ? {
        lat: (visibleMapComplaints[0] || mapComplaints[0]).latitude,
        lng: (visibleMapComplaints[0] || mapComplaints[0]).longitude,
      }
    : { lat: 22.7196, lng: 75.8577 };

  const resolutionRate =
    stats && stats.totalComplaints > 0
      ? Math.round((stats.resolvedIssues / stats.totalComplaints) * 100)
      : null;

  const citizenGuides = [
    { num: '01', title: t('home.citizenGuide1Title'), desc: t('home.citizenGuide1Desc') },
    { num: '02', title: t('home.citizenGuide2Title'), desc: t('home.citizenGuide2Desc') },
    { num: '03', title: t('home.citizenGuide3Title'), desc: t('home.citizenGuide3Desc') },
    { num: '04', title: t('home.citizenGuide4Title'), desc: t('home.citizenGuide4Desc') },
  ];

  const safeguards = [
    { title: t('home.safeguard1Title'), desc: t('home.safeguard1Desc') },
    { title: t('home.safeguard2Title'), desc: t('home.safeguard2Desc') },
    { title: t('home.safeguard3Title'), desc: t('home.safeguard3Desc') },
  ];

  const mapFilterOptions = ['All', 'Roads', 'Streetlights', 'Garbage', 'Water'] as const;

  return (
    <AppShell refreshing={refreshing} onRefresh={onRefresh}>
      <View style={styles.pageStack}>
        {loadError ? (
          <NoticeBanner tone="warning" message={t('app.offlineBanner')} />
        ) : null}

        {/* Editorial Asymmetric Civic Hero + Live Ward Command Deck */}
        <View style={[styles.heroGrid, isWide ? styles.rowSplit : styles.colStack]}>
          <View style={[styles.heroCopy, isWide ? { flex: 1.12 } : undefined]}>
            <Text accessibilityRole="header" style={[typography.display, { color: colors.textPrimary }]}>
              {t('home.heroTitle')}
            </Text>
            <Text
              style={[
                typography.body,
                { color: colors.textSecondary, fontFamily: fontFamilies.sans, maxWidth: 560 },
              ]}
            >
              {t('home.heroSubtitle')}
            </Text>

            <View style={styles.ctaCluster}>
              <Pressable
                onPress={() => router.push('/(tabs)/report')}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.primaryBtn,
                  { backgroundColor: pressed ? colors.brandPrimaryPressed : colors.brandPrimary },
                ]}
              >
                <MapPin size={17} color={colors.brandPrimaryText} />
                <Text style={[typography.label, { color: colors.brandPrimaryText, fontFamily: fontFamilies.sans }]}>
                  {t('home.primaryCta')}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => router.push('/(tabs)/map')}
                accessibilityRole="button"
                style={[
                  styles.secondaryBtn,
                  { backgroundColor: colors.bgSurface, borderColor: colors.borderStrong },
                ]}
              >
                <Compass size={16} color={colors.brandSecondary} />
                <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                  {t('home.secondaryCta')}
                </Text>
              </Pressable>
            </View>

            {/* Quick-Start Civic Category Launchpad */}
            <View style={styles.quickCategoryWrap}>
              <Text style={[typography.caption, { color: colors.textMuted, fontFamily: fontFamilies.sans }]}>
                {t('showcase.quickReportLabel')}
              </Text>
              <View style={styles.quickCategoryRow}>
                {QUICK_CATEGORIES.map(({ key, Icon }) => (
                  <Pressable
                    key={key}
                    onPress={() => router.push(`/(tabs)/report?category=${encodeURIComponent(key)}`)}
                    style={[
                      styles.categoryChip,
                      { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline },
                    ]}
                  >
                    <Icon size={14} color={colors.brandPrimary} />
                    <Text style={[typography.caption, { color: colors.textPrimary, fontFamily: fontFamilies.sans, fontWeight: '600' }]}>
                      {t(`categories.${key}`, { defaultValue: key })}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Direct Complaint ID Lookup Strip */}
            <View
              style={[
                styles.lookupBar,
                { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline },
              ]}
            >
              <Text style={[typography.caption, { color: colors.textMuted, fontFamily: fontFamilies.sans }]}>
                {t('home.trackPromptTitle')}
              </Text>
              <View style={[styles.lookupRow, isCompactPhone ? styles.lookupCol : undefined]}>
                <TextInput
                  nativeID="hero-ticket-query"
                  value={ticketQuery}
                  onChangeText={setTicketQuery}
                  onSubmitEditing={handleTrackSearch}
                  placeholder={t('home.trackPromptPlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.lookupInput,
                    isCompactPhone ? { flex: undefined, width: '100%' } : undefined,
                    {
                      backgroundColor: colors.bgCanvas,
                      borderColor: colors.borderStrong,
                      color: colors.textPrimary,
                    },
                  ]}
                />
                <Pressable
                  onPress={handleTrackSearch}
                  accessibilityRole="button"
                  style={[styles.lookupBtn, { backgroundColor: colors.brandSecondary }]}
                >
                  <Search size={15} color="#FFFDF9" />
                  <Text style={[typography.label, { color: '#FFFDF9', fontFamily: fontFamilies.sans }]}>
                    {t('home.trackPromptBtn')}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>

          {/* Right: Live Ward Command Deck & Interactive Map Filter */}
          <View
            style={[
              styles.proofPlate,
              isWide ? { flex: 1 } : undefined,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline },
            ]}
          >
            <View style={styles.plateHeadRow}>
              <View style={styles.plateHead}>
                <View style={styles.liveHeadingRow}>
                  <View
                    style={[
                      styles.liveDot,
                      { backgroundColor: colors.brandPrimary },
                      Platform.OS === 'web' ? ({ className: 'ch-live-dot' } as unknown as object) : undefined,
                    ]}
                  />
                  <Text style={[typography.h3, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                    {t('home.liveLedgerTitle')}
                  </Text>
                </View>
                <Text style={[typography.caption, { color: colors.textMuted, fontFamily: fontFamilies.sans }]}>
                  {t('home.liveLedgerSubtitle')}
                </Text>
              </View>

              {resolutionRate !== null ? (
                <View
                  style={[
                    styles.rateBadge,
                    { backgroundColor: colors.bgSurfaceTint, borderColor: colors.accentVerifiedBorder },
                  ]}
                >
                  <Text
                    style={[
                      typography.caption,
                      { color: colors.brandPrimary, fontFamily: fontFamilies.mono, fontVariant: ['tabular-nums'], fontWeight: '700' },
                    ]}
                  >
                    {resolutionRate}%
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Interactive Map Layer Filter Pills */}
            <View style={styles.mapFilterRow}>
              {mapFilterOptions.map((cat) => {
                const active = mapFilter === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => setMapFilter(cat)}
                    style={[
                      styles.mapFilterBtn,
                      {
                        backgroundColor: active ? colors.brandPrimary : colors.bgSurfaceMuted,
                        borderColor: active ? colors.brandPrimary : colors.borderHairline,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.caption,
                        { color: active ? colors.brandPrimaryText : colors.textSecondary, fontFamily: fontFamilies.sans },
                      ]}
                    >
                      {cat === 'All' ? t('showcase.filterAll') : t(`categories.${cat}`, { defaultValue: cat })}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <CivicMap
              centerLat={mapCenter.lat}
              centerLng={mapCenter.lng}
              height={240}
              markers={complaintsToMarkers(visibleMapComplaints)}
              onSelectMarker={(id) => router.push(`/track?id=${encodeURIComponent(id)}`)}
            />

            <View style={[styles.ledgerStrip, { borderTopColor: colors.borderHairline }]}>
              <LedgerStat label={t('home.statTotal')} value={stats?.totalComplaints} tone={colors.textPrimary} />
              <LedgerStat label={t('home.statResolved')} value={stats?.resolvedIssues} tone={colors.brandPrimary} />
              <LedgerStat label={t('home.statActive')} value={stats?.activeComplaints} tone={colors.accentAction} />
              <LedgerStat
                label={t('showcase.statRate')}
                value={resolutionRate !== null ? `${resolutionRate}%` : undefined}
                tone={colors.brandSecondary}
              />
            </View>
          </View>
        </View>

        {/* Civic Street Panorama + Connected 5-Stage Accountability Workflow */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <Text accessibilityRole="header" style={[typography.h1, { color: colors.textPrimary }]}>
              {t('home.howItWorksTitle')}
            </Text>
            <Text style={[typography.body, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
              {t('home.howItWorksSubtitle')}
            </Text>
          </View>

          <CivicPanorama />
          <WorkflowStepper />
        </View>

        {/* Signature Interactive Accountability Dossier & Live Dispatch */}
        <CivicCommandShowcase complaints={mapComplaints} />

        {/* Asymmetric Resident Guide + Public Safeguards & Role Matrix */}
        <View style={[styles.rowSplit, !isWide && styles.colStack]}>
          <View style={[styles.guideColumn, isWide ? { flex: 1.25 } : undefined]}>
            <Text style={[typography.h2, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
              {t('home.citizenGuideTitle')}
            </Text>
            <View style={[styles.ruleList, { borderTopColor: colors.borderHairline }]}>
              {citizenGuides.map((g) => (
                <View key={g.num} style={[styles.ruleRow, { borderBottomColor: colors.borderHairline }]}>
                  <Text
                    style={[
                      typography.h3,
                      { color: colors.accentAction, fontFamily: fontFamilies.mono, width: 34, fontVariant: ['tabular-nums'] },
                    ]}
                  >
                    {g.num}
                  </Text>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={[typography.h3, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                      {g.title}
                    </Text>
                    <Text style={[typography.bodyCompact, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                      {g.desc}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>

          <View
            style={[
              styles.safeguardPanel,
              isWide ? { flex: 0.9 } : undefined,
              { backgroundColor: colors.bgSurfaceTint, borderColor: colors.accentVerifiedBorder },
            ]}
          >
            <View style={styles.safeHead}>
              <ShieldCheck size={20} color={colors.brandPrimary} />
              <Text style={[typography.h2, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                {t('home.safeguardsTitle')}
              </Text>
            </View>
            <View style={styles.safeList}>
              {safeguards.map((item) => (
                <View key={item.title} style={[styles.safeItem, { borderBottomColor: colors.accentVerifiedBorder }]}>
                  <Text style={[typography.label, { color: colors.brandPrimary, fontFamily: fontFamilies.sans }]}>
                    {item.title}
                  </Text>
                  <Text style={[typography.bodyCompact, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                    {item.desc}
                  </Text>
                </View>
              ))}
            </View>

            <View style={styles.roleLinksRow}>
              <Pressable
                onPress={() => router.push('/citizen')}
                style={[styles.roleChip, { backgroundColor: colors.bgSurface, borderColor: colors.accentVerifiedBorder }]}
              >
                <Text style={[typography.caption, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                  {t('showcase.roleCitizens')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => router.push('/authority')}
                style={[styles.roleChip, { backgroundColor: colors.bgSurface, borderColor: colors.accentVerifiedBorder }]}
              >
                <Text style={[typography.caption, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                  {t('showcase.roleOfficers')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => router.push('/worker')}
                style={[styles.roleChip, { backgroundColor: colors.bgSurface, borderColor: colors.accentVerifiedBorder }]}
              >
                <Text style={[typography.caption, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                  {t('showcase.roleEngineers')}
                </Text>
              </Pressable>
            </View>

            <Pressable
              onPress={() =>
                router.push(
                  user?.role === 'authority'
                    ? '/authority'
                    : user?.role === 'worker'
                      ? '/worker'
                      : user
                        ? '/citizen'
                        : '/auth'
                )
              }
              style={[styles.safeBtn, { backgroundColor: colors.brandPrimary }]}
            >
              <Text style={[typography.label, { color: colors.brandPrimaryText, fontFamily: fontFamilies.sans }]}>
                {user ? t('home.openWorkspaceCta') : t('nav.signIn')}
              </Text>
              <ArrowRight size={15} color={colors.brandPrimaryText} />
            </Pressable>
          </View>
        </View>

        {/* Final Civic Action Strip */}
        <View
          style={[
            styles.finalBanner,
            { backgroundColor: colors.brandSecondary },
          ]}
        >
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={[typography.h2, { color: '#FFFDF9', fontFamily: fontFamilies.sans }]}>
              {t('home.finalCtaTitle')}
            </Text>
            <Text style={[typography.bodyCompact, { color: '#CBD7E6', fontFamily: fontFamilies.sans }]}>
              {t('home.finalCtaSubtitle')}
            </Text>
          </View>
          <View style={styles.ctaCluster}>
            <Pressable
              onPress={() => router.push('/(tabs)/report')}
              style={[styles.primaryBtn, { backgroundColor: colors.accentAction }]}
            >
              <Text style={[typography.label, { color: '#FFFDF9', fontFamily: fontFamilies.sans }]}>
                {t('home.primaryCta')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => router.push('/track')}
              style={[styles.secondaryBtn, { backgroundColor: 'transparent', borderColor: 'rgba(255,253,249,0.45)' }]}
            >
              <Text style={[typography.label, { color: '#FFFDF9', fontFamily: fontFamilies.sans }]}>
                {t('nav.track')}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </AppShell>
  );
}

function LedgerStat({
  label,
  value,
  tone,
}: {
  label: string;
  value?: number | string;
  tone: string;
}) {
  const { colors, typography } = useTheme();
  return (
    <View style={styles.ledgerCell}>
      <Text style={[typography.caption, { color: colors.textMuted, fontFamily: fontFamilies.sans }]}>
        {label}
      </Text>
      <Text
        style={[
          typography.h2,
          { color: tone, fontFamily: fontFamilies.mono, fontVariant: ['tabular-nums'] },
        ]}
      >
        {value !== undefined && value !== null ? value : '—'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pageStack: { gap: spacing.section },
  heroGrid: { gap: spacing.xxl, alignItems: 'stretch' },
  rowSplit: { flexDirection: 'row', gap: spacing.xxl },
  colStack: { flexDirection: 'column', gap: spacing.xl },
  heroCopy: { gap: spacing.lg, justifyContent: 'center' },
  ctaCluster: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.md,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  quickCategoryWrap: {
    gap: 8,
  },
  quickCategoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  lookupBar: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm,
  },
  lookupRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  lookupCol: { flexDirection: 'column', alignItems: 'stretch' },
  lookupInput: {
    flex: 1,
    minWidth: 180,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    fontSize: 14,
    fontFamily: fontFamilies.mono,
  },
  lookupBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: radius.md,
  },
  proofPlate: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.md,
  },
  plateHeadRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  plateHead: { flex: 1, gap: 2 },
  liveHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 99,
  },
  rateBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  mapFilterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  mapFilterBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  ledgerStrip: {
    borderTopWidth: 1,
    paddingTop: spacing.md,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  ledgerCell: {
    flex: 1,
    minWidth: 78,
    gap: 2,
  },
  sectionBlock: { gap: spacing.lg },
  sectionHeader: { gap: 6, maxWidth: 680 },
  guideColumn: { gap: spacing.md },
  ruleList: { borderTopWidth: 1 },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
  },
  safeguardPanel: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.xl,
    gap: spacing.lg,
    justifyContent: 'space-between',
  },
  safeHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  safeList: { gap: spacing.md },
  safeItem: {
    gap: 4,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
  },
  roleLinksRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  roleChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  safeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 46,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
  },
  finalBanner: {
    borderRadius: radius.xl,
    padding: spacing.xxl,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.lg,
  },
});
