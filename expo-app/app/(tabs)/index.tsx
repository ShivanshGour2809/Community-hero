import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowRight,
  ArrowUpRight,
  Compass,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppShell } from '../../src/components/AppShell';
import { CivicMap } from '../../src/components/CivicMap';
import { complaintsToMarkers } from '../../src/components/mapHtml';
import { CivicPanorama } from '../../src/components/CivicPanorama';
import { CivicCommandShowcase } from '../../src/components/CivicCommandShowcase';
import { CivicDispatchConsole } from '../../src/components/CivicDispatchConsole';
import { FounderShowcaseBand } from '../../src/components/FounderShowcaseBand';
import { NoticeBanner } from '../../src/components/CivicBadges';
import { WorkflowStepper } from '../../src/components/WorkflowStepper';
import { useAuth } from '../../src/context/AuthContext';
import { useResponsiveWidth } from '../../src/hooks/useResponsiveWidth';
import { civicService } from '../../src/services/civicService';
import { useTheme } from '../../src/theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../../src/theme/tokens';
import { CivicComplaint, PublicStats } from '../../src/types/civic';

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
  const [problemQuery, setProblemQuery] = useState('');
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

  const handleReportSubmit = (overrideText?: string) => {
    const clean = (overrideText ?? problemQuery).trim();
    if (!clean) {
      router.push('/(tabs)/report');
      return;
    }
    router.push(`/(tabs)/report?description=${encodeURIComponent(clean)}`);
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

  const tryPrompts = [
    t('console.try1'),
    t('console.try2'),
    t('console.try3'),
    t('console.try4'),
  ];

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
    <AppShell
      refreshing={refreshing}
      onRefresh={onRefresh}
      showGridBackground
      beforeFooter={<FounderShowcaseBand />}
    >
      <View style={styles.pageStack}>
        {loadError ? (
          <NoticeBanner tone="warning" message={t('app.offlineBanner')} />
        ) : null}

        {/* Asymmetric Grid Hero + Dark Running Civic Console */}
        <View style={[styles.heroGrid, isWide ? styles.rowSplit : styles.colStack]}>
          <View style={[styles.heroCopy, isWide ? { flex: 1.08 } : undefined]}>
            <View style={styles.headlineStack}>
              <Text accessibilityRole="header" style={[typography.display, { color: colors.textPrimary }]}>
                {t('home.heroTitle')}
              </Text>
              <View style={styles.accentHeadingWrap}>
                <Text style={[typography.display, { color: colors.brandPrimary }]}>
                  {t('console.heroAccent')}
                </Text>
                <View style={[styles.accentUnderline, { backgroundColor: colors.brandPrimary }]} />
              </View>
            </View>

            <Text
              style={[
                typography.body,
                { color: colors.textSecondary, fontFamily: fontFamilies.sans, maxWidth: 550 },
              ]}
            >
              {t('home.heroSubtitle')}
            </Text>

            <View style={styles.ctaCluster}>
              <Pressable
                onPress={() => router.push('/(tabs)/report')}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.pillPrimaryBtn,
                  { backgroundColor: pressed ? colors.brandPrimaryPressed : colors.textPrimary },
                ]}
              >
                <MapPin size={16} color={colors.bgSurface} />
                <Text style={[typography.label, { color: colors.bgSurface, fontFamily: fontFamilies.sans }]}>
                  {t('home.primaryCta')}
                </Text>
                <ArrowRight size={15} color={colors.bgSurface} />
              </Pressable>

              <Pressable
                onPress={() => router.push('/track')}
                accessibilityRole="button"
                style={[
                  styles.pillSecondaryBtn,
                  { backgroundColor: colors.bgSurface, borderColor: colors.borderStrong },
                ]}
              >
                <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                  {t('nav.track')}
                </Text>
                <ArrowUpRight size={15} color={colors.brandSecondary} />
              </Pressable>
            </View>

            {/* Interactive Civic Issue Launch Card */}
            <View
              style={[
                styles.problemCard,
                { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline },
              ]}
            >
              <View style={styles.problemHead}>
                <Text
                  style={[
                    typography.caption,
                    { color: colors.textMuted, fontFamily: fontFamilies.mono, letterSpacing: 0.5 },
                  ]}
                >
                  {t('console.problemLabel')}
                </Text>
                <Text style={[typography.caption, { color: colors.textMuted, fontFamily: fontFamilies.sans }]}>
                  EN / हिन्दी / Hinglish
                </Text>
              </View>

              <View style={[styles.lookupRow, isCompactPhone ? styles.lookupCol : undefined]}>
                <TextInput
                  nativeID="hero-problem-input"
                  value={problemQuery}
                  onChangeText={setProblemQuery}
                  onSubmitEditing={() => handleReportSubmit()}
                  placeholder={t('console.problemPlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.problemInput,
                    isCompactPhone ? { flex: undefined, width: '100%' } : undefined,
                    {
                      backgroundColor: colors.bgCanvas,
                      borderColor: colors.borderStrong,
                      color: colors.textPrimary,
                    },
                  ]}
                />
                <Pressable
                  onPress={() => handleReportSubmit()}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.analyzeBtn,
                    { backgroundColor: pressed ? colors.brandPrimaryPressed : colors.brandPrimary },
                  ]}
                >
                  <Sparkles size={15} color="#FFFDF9" />
                  <Text style={[typography.label, { color: '#FFFDF9', fontFamily: fontFamilies.sans }]}>
                    {t('console.analyzeCta')}
                  </Text>
                </Pressable>
              </View>

              <View style={styles.tryRow}>
                <Text
                  style={[
                    typography.caption,
                    { color: colors.textMuted, fontFamily: fontFamilies.mono, marginTop: 4 },
                  ]}
                >
                  {t('console.tryLabel')}
                </Text>
                <View style={styles.tryChipsWrap}>
                  {tryPrompts.map((prompt) => (
                    <Pressable
                      key={prompt}
                      onPress={() => {
                        setProblemQuery(prompt);
                        handleReportSubmit(prompt);
                      }}
                      style={[
                        styles.tryChip,
                        { backgroundColor: colors.bgCanvas, borderColor: colors.borderHairline },
                      ]}
                    >
                      <Text
                        style={[typography.caption, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}
                        numberOfLines={1}
                      >
                        {prompt}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>
          </View>

          {/* Right Column: Dark Running Civic Dispatch Console */}
          <View style={isWide ? { flex: 0.96 } : undefined}>
            <CivicDispatchConsole complaints={mapComplaints} stats={stats} />
          </View>
        </View>

        {/* Live Ward Map + Public Ledger & Quick Complaint Lookup */}
        <View
          style={[
            styles.proofPlate,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline },
          ]}
        >
          <View style={[styles.mapHeaderSplit, !isWide && styles.colStack]}>
            <View style={styles.plateHead}>
              <View style={styles.liveHeadingRow}>
                <View
                  style={[
                    styles.liveDot,
                    { backgroundColor: colors.brandPrimary },
                    Platform.OS === 'web' ? ({ className: 'ch-live-dot' } as unknown as object) : undefined,
                  ]}
                />
                <Text accessibilityRole="header" style={[typography.h2, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                  {t('home.liveLedgerTitle')}
                </Text>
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
              <Text style={[typography.caption, { color: colors.textMuted, fontFamily: fontFamilies.sans }]}>
                {t('home.liveLedgerSubtitle')}
              </Text>
            </View>

            {/* Direct Complaint ID Lookup Bar */}
            <View style={[styles.lookupRow, isCompactPhone ? styles.lookupCol : { minWidth: isWide ? 360 : undefined }]}>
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
            height={270}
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
              <Compass size={15} color={colors.brandPrimaryText} />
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
  heroGrid: { gap: spacing.xxl, alignItems: 'center' },
  rowSplit: { flexDirection: 'row', gap: spacing.xxl },
  colStack: { flexDirection: 'column', gap: spacing.xl },
  heroCopy: { gap: spacing.lg, justifyContent: 'center' },
  headlineStack: { gap: 4 },
  accentHeadingWrap: { alignSelf: 'flex-start', gap: 6 },
  accentUnderline: { height: 3, width: '92%', borderRadius: 99, opacity: 0.72 },
  ctaCluster: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  pillPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 22,
    borderRadius: radius.pill,
  },
  pillSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 20,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  problemCard: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.md,
    shadowColor: '#15221C',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 2,
  },
  problemHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  problemInput: {
    flex: 1,
    minWidth: 200,
    minHeight: 46,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    fontSize: 14,
    fontFamily: fontFamilies.sans,
  },
  analyzeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    minHeight: 46,
    paddingHorizontal: 18,
    borderRadius: radius.md,
  },
  tryRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  tryChipsWrap: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tryChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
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
  mapHeaderSplit: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    flexWrap: 'wrap',
  },
  plateHead: { flex: 1, minWidth: 220, gap: 2 },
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
    paddingVertical: 3,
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
});
