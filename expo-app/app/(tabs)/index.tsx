import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  Construction,
  Droplets,
  Lightbulb,
  MapPin,
  Search,
  ShieldCheck,
  Trash2,
  Waves,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppShell } from '../../src/components/AppShell';
import { NoticeBanner, StatusBadge } from '../../src/components/CivicBadges';
import { CivicCommandShowcase } from '../../src/components/CivicCommandShowcase';
import { CivicMap } from '../../src/components/CivicMap';
import { CivicPanorama } from '../../src/components/CivicPanorama';
import { FounderShowcaseBand } from '../../src/components/FounderShowcaseBand';
import { WorkflowStepper } from '../../src/components/WorkflowStepper';
import { complaintsToMarkers } from '../../src/components/mapHtml';
import { useAuth } from '../../src/context/AuthContext';
import { useResponsiveWidth } from '../../src/hooks/useResponsiveWidth';
import { civicService } from '../../src/services/civicService';
import { useTheme } from '../../src/theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../../src/theme/tokens';
import { CivicComplaint, PublicStats } from '../../src/types/civic';

const QUICK_CATEGORIES = [
  { key: 'Roads', Icon: Construction },
  { key: 'Streetlights', Icon: Lightbulb },
  { key: 'Garbage', Icon: Trash2 },
  { key: 'Water', Icon: Droplets },
  { key: 'Drainage', Icon: Waves },
] as const;

export default function HomeScreen() {
  const { t } = useTranslation();
  const { colors, mode, typography } = useTheme();
  const { user } = useAuth();
  const width = useResponsiveWidth(1200);
  const router = useRouter();

  const isWide = width >= 920;
  const isCompactPhone = width < 480;
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [mapComplaints, setMapComplaints] = useState<CivicComplaint[]>([]);
  const [mapFilter, setMapFilter] = useState<string>('All');
  const [spotlightIndex, setSpotlightIndex] = useState(0);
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

  useEffect(() => {
    setSpotlightIndex(0);
  }, [mapFilter, mapComplaints.length]);

  const spotlightTicket =
    visibleMapComplaints.length > 0
      ? visibleMapComplaints[spotlightIndex % visibleMapComplaints.length]
      : null;

  const mapCenter = spotlightTicket || mapComplaints[0]
    ? {
        lat: (spotlightTicket || mapComplaints[0]).latitude,
        lng: (spotlightTicket || mapComplaints[0]).longitude,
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
  const headerStripBg = mode === 'dark' ? '#101D30' : '#1B365D';
  const headerStripBorder = mode === 'dark' ? '#233654' : '#264775';

  return (
    <AppShell
      refreshing={refreshing}
      onRefresh={onRefresh}
      beforeFooter={<FounderShowcaseBand />}
    >
      <View style={styles.pageStack}>
        {loadError ? (
          <NoticeBanner tone="warning" message={t('app.offlineBanner')} />
        ) : null}

        {/* Original Civic Hero: Left Action & Quick-Report Launcher + Right Live Municipal Ward Plate */}
        <View style={[styles.heroGrid, isWide ? styles.rowSplit : styles.colStack]}>
          <View style={[styles.heroCopy, isWide ? { flex: 1.02 } : undefined]}>
            <Text accessibilityRole="header" style={[typography.display, { color: colors.textPrimary }]}>
              {t('home.heroTitle')}
            </Text>

            <Text
              style={[
                typography.body,
                { color: colors.textSecondary, fontFamily: fontFamilies.sans, maxWidth: 540 },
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
                  { backgroundColor: pressed ? colors.brandPrimaryPressed : colors.brandPrimary },
                ]}
              >
                <MapPin size={16} color={colors.brandPrimaryText} />
                <Text style={[typography.label, { color: colors.brandPrimaryText, fontFamily: fontFamilies.sans }]}>
                  {t('home.primaryCta')}
                </Text>
                <ArrowRight size={15} color={colors.brandPrimaryText} />
              </Pressable>

              <Pressable
                onPress={() => router.push('/(tabs)/map')}
                accessibilityRole="button"
                style={[
                  styles.pillSecondaryBtn,
                  { backgroundColor: colors.bgSurface, borderColor: colors.borderStrong },
                ]}
              >
                <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                  {t('home.secondaryCta')}
                </Text>
                <ArrowUpRight size={15} color={colors.brandSecondary} />
              </Pressable>
            </View>

            {/* Quick-Launch by Civic Category */}
            <View
              style={[
                styles.quickLaunchCard,
                { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline },
              ]}
            >
              <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                {t('showcase.quickReportLabel')}
              </Text>
              <View style={styles.catGrid}>
                {QUICK_CATEGORIES.map(({ key, Icon }) => (
                  <Pressable
                    key={key}
                    onPress={() => router.push(`/(tabs)/report?category=${encodeURIComponent(key)}`)}
                    style={({ pressed }) => [
                      styles.catPill,
                      {
                        backgroundColor: pressed ? colors.bgSurfaceTint : colors.bgCanvas,
                        borderColor: pressed ? colors.accentVerifiedBorder : colors.borderHairline,
                      },
                    ]}
                  >
                    <Icon size={14} color={colors.brandPrimary} />
                    <Text style={[typography.caption, { color: colors.textPrimary, fontFamily: fontFamilies.sans, fontWeight: '600' }]}>
                      {t(`categories.${key}`, { defaultValue: key })}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {/* Direct Ticket ID Lookup Strip */}
              <View style={[styles.lookupDivider, { borderTopColor: colors.borderHairline }]}>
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
          </View>

          {/* Right Column: Live Municipal Ward Command Plate */}
          <View
            style={[
              styles.wardPlate,
              isWide ? { flex: 1.04 } : undefined,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline },
            ]}
          >
            {/* Institutional Civic Navy Strip */}
            <View style={[styles.wardHeaderStrip, { backgroundColor: headerStripBg, borderBottomColor: headerStripBorder }]}>
              <View style={styles.wardHeaderLeft}>
                <View
                  style={[
                    styles.liveDot,
                    { backgroundColor: '#5BE1A4' },
                    Platform.OS === 'web' ? ({ className: 'ch-live-dot' } as unknown as object) : undefined,
                  ]}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.wardHeaderTitle} numberOfLines={1}>
                    {t('home.liveLedgerTitle')}
                  </Text>
                  <Text style={styles.wardHeaderSub} numberOfLines={1}>
                    {t('home.liveLedgerSubtitle')}
                  </Text>
                </View>
              </View>

              {resolutionRate !== null ? (
                <View style={styles.wardRatePill}>
                  <Text style={styles.wardRateText}>{resolutionRate}%</Text>
                </View>
              ) : null}
            </View>

            <View style={styles.wardBody}>
              {/* Live Category Filter Strip */}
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
                          {
                            color: active ? colors.brandPrimaryText : colors.textSecondary,
                            fontFamily: fontFamilies.sans,
                            fontWeight: active ? '600' : '500',
                          },
                        ]}
                      >
                        {cat === 'All' ? t('showcase.filterAll') : t(`categories.${cat}`, { defaultValue: cat })}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Live OpenStreetMap Viewport */}
              <CivicMap
                centerLat={mapCenter.lat}
                centerLng={mapCenter.lng}
                height={244}
                markers={complaintsToMarkers(visibleMapComplaints)}
                onSelectMarker={(id) => router.push(`/track?id=${encodeURIComponent(id)}`)}
              />

              {/* Live Selected Ticket Spotlight Bar */}
              {spotlightTicket ? (
                <View
                  style={[
                    styles.spotlightBar,
                    { backgroundColor: colors.bgCanvas, borderColor: colors.borderHairline },
                  ]}
                >
                  <View style={{ flex: 1, gap: 4 }}>
                    <View style={styles.spotlightTopRow}>
                      <Text style={[typography.caption, { color: colors.brandSecondary, fontFamily: fontFamilies.mono, fontWeight: '700' }]}>
                        {spotlightTicket.complaintId}
                      </Text>
                      <StatusBadge status={spotlightTicket.status} />
                    </View>
                    <Text
                      style={[typography.caption, { color: colors.textPrimary, fontFamily: fontFamilies.sans, fontWeight: '600' }]}
                      numberOfLines={1}
                    >
                      {t(`categories.${spotlightTicket.category}`, { defaultValue: spotlightTicket.category })}
                      {' · '}
                      {spotlightTicket.address || spotlightTicket.description}
                    </Text>
                  </View>

                  <View style={styles.spotlightActions}>
                    {visibleMapComplaints.length > 1 ? (
                      <View style={styles.cycleGroup}>
                        <Pressable
                          onPress={() =>
                            setSpotlightIndex(
                              (prev) => (prev - 1 + visibleMapComplaints.length) % visibleMapComplaints.length
                            )
                          }
                          accessibilityLabel="Previous ticket"
                          style={[styles.cycleBtn, { borderColor: colors.borderStrong, backgroundColor: colors.bgSurface }]}
                        >
                          <ChevronLeft size={14} color={colors.textPrimary} />
                        </Pressable>
                        <Pressable
                          onPress={() =>
                            setSpotlightIndex((prev) => (prev + 1) % visibleMapComplaints.length)
                          }
                          accessibilityLabel="Next ticket"
                          style={[styles.cycleBtn, { borderColor: colors.borderStrong, backgroundColor: colors.bgSurface }]}
                        >
                          <ChevronRight size={14} color={colors.textPrimary} />
                        </Pressable>
                      </View>
                    ) : null}

                    <Pressable
                      onPress={() => router.push(`/track?id=${encodeURIComponent(spotlightTicket.complaintId)}`)}
                      style={[styles.spotlightOpenBtn, { backgroundColor: colors.bgSurfaceTint, borderColor: colors.accentVerifiedBorder }]}
                    >
                      <Text style={[typography.caption, { color: colors.brandPrimary, fontFamily: fontFamilies.sans, fontWeight: '700' }]}>
                        {t('nav.track')}
                      </Text>
                      <ArrowUpRight size={13} color={colors.brandPrimary} />
                    </Pressable>
                  </View>
                </View>
              ) : null}

              {/* Live Tabular Ledger Strip */}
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
  quickLaunchCard: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.md,
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  catPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  lookupDivider: {
    borderTopWidth: 1,
    paddingTop: spacing.md,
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
    paddingHorizontal: 16,
    borderRadius: radius.md,
  },
  wardPlate: {
    borderRadius: radius.xl,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#15221C',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 3,
  },
  wardHeaderStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  wardHeaderLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  wardHeaderTitle: {
    color: '#FFFDF9',
    fontSize: 15,
    fontWeight: '700',
    fontFamily: fontFamilies.sans,
  },
  wardHeaderSub: {
    color: '#B6C9DF',
    fontSize: 12,
    fontFamily: fontFamilies.sans,
  },
  wardRatePill: {
    backgroundColor: '#165B43',
    borderColor: '#48B584',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  wardRateText: {
    color: '#FFFDF9',
    fontSize: 12,
    fontWeight: '700',
    fontFamily: fontFamilies.mono,
    fontVariant: ['tabular-nums'],
  },
  wardBody: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  liveDot: {
    width: 9,
    height: 9,
    borderRadius: 99,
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
  spotlightBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
    padding: 10,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  spotlightTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  spotlightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cycleGroup: {
    flexDirection: 'row',
    gap: 4,
  },
  cycleBtn: {
    width: 28,
    height: 28,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spotlightOpenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.sm,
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
    minWidth: 74,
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
