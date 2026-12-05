import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  CheckCircle2,
  Clock,
  Database,
  GitMerge,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { HorizontalBreakdownChart } from '../components/AnalyticsCharts';
import {
  NoticeBanner,
  SectionCard,
  SeverityBadge,
  StateMessage,
  StatusBadge,
} from '../components/CivicBadges';
import { useAuth } from '../context/AuthContext';
import { resolveMediaUrl } from '../services/apiClient';
import {
  civicService,
  COMPLAINT_STATUSES,
  SEVERITY_LEVELS,
} from '../services/civicService';
import { useTheme } from '../theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../theme/tokens';
import { CivicComplaint, CivicUser, RepairEvidence } from '../types/civic';

type AuthorityTab = 'queue' | 'duplicates' | 'repairs' | 'analytics';

export function AuthorityView() {
  const { t } = useTranslation();
  const { colors, typography } = useTheme();
  const { user } = useAuth();
  const router = useRouter();

  const [tab, setTab] = useState<AuthorityTab>('queue');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [complaints, setComplaints] = useState<CivicComplaint[]>([]);
  const [workers, setWorkers] = useState<CivicUser[]>([]);
  const [repairs, setRepairs] = useState<RepairEvidence[]>([]);
  const [waConfigured, setWaConfigured] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ tone: 'success' | 'danger' | 'info'; text: string } | null>(null);

  // Per-complaint inline edit drafts
  const [drafts, setDrafts] = useState<
    Record<string, { status: string; severity: string; workerId: string; days: string; note: string }>
  >({});

  const loadAll = useCallback(async () => {
    if (!user || user.role !== 'authority') {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [cRes, wRes, rRes, waRes] = await Promise.all([
        civicService.getComplaints(),
        civicService.getWorkers(),
        civicService.getRepairs(),
        civicService.getWhatsappStatus().catch(() => ({ configured: false })),
      ]);
      const list = cRes.complaints || [];
      setComplaints(list);
      setWorkers(wRes.workers || []);
      setRepairs(rRes.repairEvidence || []);
      setWaConfigured(Boolean(waRes.configured));

      const nextDrafts: typeof drafts = {};
      list.forEach((c) => {
        nextDrafts[c.complaintId] = {
          status: c.status,
          severity: c.severity || 'Medium',
          workerId: c.assignedWorkerId || '',
          days: '3',
          note: '',
        };
      });
      setDrafts(nextDrafts);
    } catch (err) {
      setBanner({ tone: 'danger', text: err instanceof Error ? err.message : t('app.offlineBanner') });
    } finally {
      setLoading(false);
    }
  }, [t, user]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const duplicateCandidates = useMemo(
    () => complaints.filter((c) => c.needsDuplicateReview),
    [complaints]
  );

  const filteredComplaints = useMemo(() => {
    if (statusFilter === 'ALL') return complaints;
    return complaints.filter((c) => c.status === statusFilter);
  }, [complaints, statusFilter]);

  const handleSaveTriage = async (complaintId: string) => {
    const d = drafts[complaintId];
    if (!d) return;
    setBanner(null);
    const daysNum = Number.parseInt(d.days, 10);
    const deadlineIso =
      !Number.isNaN(daysNum) && daysNum > 0
        ? new Date(Date.now() + daysNum * 86400 * 1000).toISOString()
        : undefined;
    try {
      await civicService.authorityUpdateComplaint(complaintId, {
        status: d.status,
        severity: d.severity,
        assignedWorkerId: d.workerId || undefined,
        deadline: deadlineIso,
        note: d.note.trim() || undefined,
      });
      setBanner({ tone: 'success', text: `${complaintId}: ${t('authority.saveUpdateBtn')}` });
      await loadAll();
    } catch (err) {
      setBanner({ tone: 'danger', text: err instanceof Error ? err.message : 'Update failed' });
    }
  };

  const handleDuplicateDecision = async (
    complaint: CivicComplaint,
    action: 'link' | 'keep_separate'
  ) => {
    setBanner(null);
    try {
      await civicService.reviewDuplicate(
        complaint.complaintId,
        action,
        complaint.potentialDuplicateOf || undefined
      );
      setBanner({ tone: 'success', text: `${complaint.complaintId}: ${action}` });
      await loadAll();
    } catch (err) {
      setBanner({ tone: 'danger', text: err instanceof Error ? err.message : 'Action failed' });
    }
  };

  const handleRepairDecision = async (
    evidenceId: string,
    decision: 'Approved - Resolved' | 'Rejected - Needs Rework'
  ) => {
    setBanner(null);
    try {
      await civicService.decideRepairEvidence(evidenceId, decision);
      setBanner({ tone: 'success', text: `${evidenceId}: ${decision}` });
      await loadAll();
    } catch (err) {
      setBanner({ tone: 'danger', text: err instanceof Error ? err.message : 'Decision failed' });
    }
  };

  const handleScanSla = async () => {
    try {
      const res = await civicService.scanOverdueSla();
      setBanner({ tone: 'info', text: t('authority.slaScanDone', { count: res.overdueCount }) });
      await loadAll();
    } catch (err) {
      setBanner({ tone: 'danger', text: err instanceof Error ? err.message : 'SLA scan failed' });
    }
  };

  const handleSeedDemo = async () => {
    try {
      await civicService.seedDemoData();
      setBanner({ tone: 'success', text: t('authority.seedDemoBtn') });
      await loadAll();
    } catch (err) {
      setBanner({ tone: 'danger', text: err instanceof Error ? err.message : 'Seed failed' });
    }
  };

  if (!user || user.role !== 'authority') {
    return (
      <StateMessage
        type="error"
        title={t('authority.forbiddenTitle')}
        message={t('authority.forbiddenBody')}
        actionLabel={t('nav.signIn')}
        onAction={() => router.push('/auth')}
      />
    );
  }

  // Analytics datasets
  const statusBuckets = COMPLAINT_STATUSES.map((st, idx) => ({
    label: t(`statuses.${st}`),
    count: complaints.filter((c) => c.status === st).length,
    color: idx === 4 ? colors.accentVerified : idx === 5 ? colors.statusDanger : colors.brandPrimary,
  }));

  const categoryCounts: Record<string, number> = {};
  complaints.forEach((c) => {
    categoryCounts[c.category] = (categoryCounts[c.category] || 0) + 1;
  });
  const categoryBuckets = Object.entries(categoryCounts).map(([cat, count]) => ({
    label: t(`categories.${cat}`, { defaultValue: cat }),
    count,
    color: colors.statusInfo,
  }));

  const severityBuckets = SEVERITY_LEVELS.map((sev) => ({
    label: t(`severities.${sev}`),
    count: complaints.filter((c) => c.severity === sev).length,
    color:
      sev === 'Critical'
        ? colors.statusDanger
        : sev === 'High'
          ? colors.statusWarning
          : colors.brandPrimary,
  }));

  return (
    <View style={styles.root}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[typography.h1, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
            {t('authority.title')}
          </Text>
          <Text style={[typography.bodyCompact, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
            {t('authority.subtitle')}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            onPress={handleScanSla}
            style={[styles.secondaryBtn, { borderColor: colors.borderHairline, backgroundColor: colors.bgSurface }]}
          >
            <Clock size={15} color={colors.statusWarning} />
            <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '600', fontFamily: fontFamilies.sans }]}>
              {t('authority.scanSlaBtn')}
            </Text>
          </Pressable>
          <Pressable
            onPress={handleSeedDemo}
            style={[styles.secondaryBtn, { borderColor: colors.borderHairline, backgroundColor: colors.bgSurface }]}
          >
            <Database size={15} color={colors.brandPrimary} />
            <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '600', fontFamily: fontFamilies.sans }]}>
              {t('authority.seedDemoBtn')}
            </Text>
          </Pressable>
          <Pressable
            onPress={loadAll}
            style={[styles.secondaryBtn, { borderColor: colors.borderHairline, backgroundColor: colors.bgSurface }]}
          >
            <RefreshCw size={15} color={colors.textPrimary} />
          </Pressable>
        </View>
      </View>

      {banner ? <NoticeBanner tone={banner.tone} message={banner.text} /> : null}

      <View style={[styles.tabRow, { backgroundColor: colors.bgSurfaceMuted, borderColor: colors.borderHairline }]}>
        {(
          [
            { key: 'queue', label: `${t('authority.tabQueue')} (${complaints.length})` },
            { key: 'duplicates', label: `${t('authority.tabDuplicates')} (${duplicateCandidates.length})` },
            { key: 'repairs', label: `${t('authority.tabRepairs')} (${repairs.length})` },
            { key: 'analytics', label: t('authority.tabAnalytics') },
          ] as const
        ).map((item) => {
          const active = tab === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setTab(item.key)}
              style={[
                styles.tabBtn,
                active ? { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline } : undefined,
              ]}
            >
              <Text
                style={[
                  typography.caption,
                  {
                    color: active ? colors.brandPrimary : colors.textSecondary,
                    fontWeight: '700',
                    fontFamily: fontFamilies.sans,
                  },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {loading ? (
        <StateMessage type="loading" title={t('app.loading')} />
      ) : tab === 'queue' ? (
        <View style={styles.sectionGap}>
          <View style={styles.filterRow}>
            {['ALL', ...COMPLAINT_STATUSES].map((st) => {
              const active = statusFilter === st;
              return (
                <Pressable
                  key={st}
                  onPress={() => setStatusFilter(st)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? colors.brandPrimary : colors.bgSurface,
                      borderColor: active ? colors.brandPrimary : colors.borderHairline,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.caption,
                      { color: active ? colors.brandPrimaryText : colors.textSecondary, fontWeight: '600', fontFamily: fontFamilies.sans },
                    ]}
                  >
                    {st === 'ALL' ? t('authority.allStatuses') : t(`statuses.${st}`)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {filteredComplaints.length === 0 ? (
            <StateMessage type="empty" title={t('citizen.emptyTitle')} />
          ) : (
            filteredComplaints.map((c) => {
              const d = drafts[c.complaintId] || {
                status: c.status,
                severity: c.severity,
                workerId: c.assignedWorkerId || '',
                days: '3',
                note: '',
              };
              const updateDraft = (patch: Partial<typeof d>) =>
                setDrafts((prev) => ({ ...prev, [c.complaintId]: { ...d, ...patch } }));

              return (
                <SectionCard key={c.complaintId} style={styles.ticketCard}>
                  <View style={styles.ticketHead}>
                    <View style={styles.badgeCluster}>
                      <Text style={[typography.label, { color: colors.brandPrimary, fontFamily: fontFamilies.mono }]}>
                        {c.complaintId}
                      </Text>
                      <StatusBadge status={c.status} />
                      <SeverityBadge severity={c.severity} />
                    </View>
                    <Text style={[typography.caption, { color: colors.textMuted, fontFamily: fontFamilies.sans }]}>
                      {t(`categories.${c.category}`, { defaultValue: c.category })}
                    </Text>
                  </View>

                  <Text style={[typography.body, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                    {c.description}
                  </Text>
                  <Text style={[typography.caption, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                    {c.address || `${c.latitude.toFixed(4)}, ${c.longitude.toFixed(4)}`}
                  </Text>

                  <View style={styles.controlBlock}>
                    <Text style={[typography.caption, { color: colors.textMuted, fontFamily: fontFamilies.sans }]}>
                      {t('authority.statusUpdateLabel')}
                    </Text>
                    <View style={styles.filterRow}>
                      {COMPLAINT_STATUSES.map((st) => (
                        <Pressable
                          key={st}
                          onPress={() => updateDraft({ status: st })}
                          style={[
                            styles.smallChip,
                            {
                              backgroundColor: d.status === st ? colors.bgSurfaceTint : colors.bgSurfaceMuted,
                              borderColor: d.status === st ? colors.brandPrimary : colors.borderHairline,
                            },
                          ]}
                        >
                          <Text style={[typography.caption, { color: d.status === st ? colors.brandPrimary : colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                            {t(`statuses.${st}`)}
                          </Text>
                        </Pressable>
                      ))}
                    </View>

                    <Text style={[typography.caption, { color: colors.textMuted, marginTop: 6, fontFamily: fontFamilies.sans }]}>
                      {t('authority.assignWorkerLabel')}
                    </Text>
                    <View style={styles.filterRow}>
                      <Pressable
                        onPress={() => updateDraft({ workerId: '' })}
                        style={[
                          styles.smallChip,
                          {
                            backgroundColor: !d.workerId ? colors.bgSurfaceTint : colors.bgSurfaceMuted,
                            borderColor: !d.workerId ? colors.brandPrimary : colors.borderHairline,
                          },
                        ]}
                      >
                        <Text style={[typography.caption, { color: !d.workerId ? colors.brandPrimary : colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                          {t('authority.unassigned')}
                        </Text>
                      </Pressable>
                      {workers.map((w) => (
                        <Pressable
                          key={w.userId}
                          onPress={() => updateDraft({ workerId: w.userId })}
                          style={[
                            styles.smallChip,
                            {
                              backgroundColor: d.workerId === w.userId ? colors.bgSurfaceTint : colors.bgSurfaceMuted,
                              borderColor: d.workerId === w.userId ? colors.brandPrimary : colors.borderHairline,
                            },
                          ]}
                        >
                          <Text style={[typography.caption, { color: d.workerId === w.userId ? colors.brandPrimary : colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                            {w.name}
                          </Text>
                        </Pressable>
                      ))}
                    </View>

                    <View style={styles.inlineInputs}>
                      <View style={{ flex: 1, minWidth: 180 }}>
                        <Text style={[typography.caption, { color: colors.textMuted, marginBottom: 4, fontFamily: fontFamilies.sans }]}>
                          {t('authority.authorityNoteLabel')}
                        </Text>
                        <TextInput
                          value={d.note}
                          onChangeText={(txt) => updateDraft({ note: txt })}
                          placeholder={t('authority.authorityNotePlaceholder')}
                          placeholderTextColor={colors.textMuted}
                          style={[
                            styles.input,
                            { backgroundColor: colors.bgCanvas, borderColor: colors.borderStrong, color: colors.textPrimary },
                          ]}
                        />
                      </View>
                      <View style={{ width: 120 }}>
                        <Text style={[typography.caption, { color: colors.textMuted, marginBottom: 4, fontFamily: fontFamilies.sans }]}>
                          {t('authority.deadlineDaysLabel')}
                        </Text>
                        <TextInput
                          value={d.days}
                          onChangeText={(txt) => updateDraft({ days: txt })}
                          keyboardType="number-pad"
                          style={[
                            styles.input,
                            { backgroundColor: colors.bgCanvas, borderColor: colors.borderStrong, color: colors.textPrimary },
                          ]}
                        />
                      </View>
                    </View>

                    <Pressable
                      onPress={() => handleSaveTriage(c.complaintId)}
                      style={[styles.primaryBtn, { backgroundColor: colors.brandPrimary, alignSelf: 'flex-start', marginTop: 6 }]}
                    >
                      <Text style={[typography.label, { color: colors.brandPrimaryText, fontFamily: fontFamilies.sans }]}>
                        {t('authority.saveUpdateBtn')}
                      </Text>
                    </Pressable>
                  </View>
                </SectionCard>
              );
            })
          )}
        </View>
      ) : tab === 'duplicates' ? (
        <View style={styles.sectionGap}>
          <Text style={[typography.h3, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
            {t('authority.dupPendingTitle')}
          </Text>
          {duplicateCandidates.length === 0 ? (
            <StateMessage type="empty" title={t('authority.dupEmpty')} />
          ) : (
            duplicateCandidates.map((c) => (
              <SectionCard key={c.complaintId} style={styles.ticketCard}>
                <View style={styles.ticketHead}>
                  <Text style={[typography.label, { color: colors.brandPrimary, fontFamily: fontFamilies.mono }]}>
                    {c.complaintId}
                  </Text>
                  <StatusBadge status={c.status} />
                </View>
                <Text style={[typography.body, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                  {c.description}
                </Text>
                <NoticeBanner
                  tone="warning"
                  message={`Candidate Master Ticket: ${c.potentialDuplicateOf || 'Nearby report'}`}
                />
                <View style={styles.headerActions}>
                  <Pressable
                    onPress={() => handleDuplicateDecision(c, 'link')}
                    style={[styles.primaryBtn, { backgroundColor: colors.brandPrimary }]}
                  >
                    <GitMerge size={15} color={colors.brandPrimaryText} />
                    <Text style={[typography.label, { color: colors.brandPrimaryText, fontFamily: fontFamilies.sans }]}>
                      {t('authority.linkToMasterBtn')}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => handleDuplicateDecision(c, 'keep_separate')}
                    style={[styles.secondaryBtn, { borderColor: colors.borderHairline, backgroundColor: colors.bgSurfaceMuted }]}
                  >
                    <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                      {t('authority.keepSeparateBtn')}
                    </Text>
                  </Pressable>
                </View>
              </SectionCard>
            ))
          )}
        </View>
      ) : tab === 'repairs' ? (
        <View style={styles.sectionGap}>
          <Text style={[typography.h3, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
            {t('authority.repairsPendingTitle')}
          </Text>
          {repairs.length === 0 ? (
            <StateMessage type="empty" title={t('authority.repairsEmpty')} />
          ) : (
            repairs.map((ev) => {
              const afterUri = resolveMediaUrl(ev.afterImageUrl);
              return (
                <SectionCard key={ev.evidenceId} style={styles.ticketCard}>
                  <View style={styles.ticketHead}>
                    <Text style={[typography.label, { color: colors.brandPrimary, fontFamily: fontFamilies.mono }]}>
                      {ev.complaintId} · {ev.evidenceId}
                    </Text>
                    <Text style={[typography.caption, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                      {ev.authorityDecision || 'Pending Authority Review'}
                    </Text>
                  </View>
                  {ev.workerNote ? (
                    <Text style={[typography.body, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                      {ev.workerNote}
                    </Text>
                  ) : null}
                  {afterUri ? (
                    <Image source={{ uri: afterUri }} style={styles.thumb} resizeMode="cover" />
                  ) : null}
                  {ev.aiVerification?.explanation ? (
                    <NoticeBanner
                      tone="info"
                      title={`Gemini AI Audit: ${ev.aiVerification.statusVerdict || 'Assessed'}`}
                      message={ev.aiVerification.explanation}
                    />
                  ) : null}
                  {!ev.authorityDecision ? (
                    <View style={styles.headerActions}>
                      <Pressable
                        onPress={() => handleRepairDecision(ev.evidenceId, 'Approved - Resolved')}
                        style={[styles.primaryBtn, { backgroundColor: colors.accentVerified }]}
                      >
                        <CheckCircle2 size={15} color="#FFFFFF" />
                        <Text style={[typography.label, { color: '#FFFFFF', fontFamily: fontFamilies.sans }]}>
                          {t('authority.approveRepairBtn')}
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => handleRepairDecision(ev.evidenceId, 'Rejected - Needs Rework')}
                        style={[styles.secondaryBtn, { borderColor: colors.statusDangerBorder, backgroundColor: colors.statusDangerBg }]}
                      >
                        <XCircle size={15} color={colors.statusDanger} />
                        <Text style={[typography.label, { color: colors.statusDanger, fontFamily: fontFamilies.sans }]}>
                          {t('authority.rejectRepairBtn')}
                        </Text>
                      </Pressable>
                    </View>
                  ) : null}
                </SectionCard>
              );
            })
          )}
        </View>
      ) : (
        <View style={styles.sectionGap}>
          <View style={styles.chartsRow}>
            <HorizontalBreakdownChart title={t('authority.analyticsStatusTitle')} items={statusBuckets} />
            <HorizontalBreakdownChart title={t('authority.analyticsCategoryTitle')} items={categoryBuckets} />
            <HorizontalBreakdownChart title={t('authority.analyticsSeverityTitle')} items={severityBuckets} />
          </View>
          <SectionCard style={styles.ticketCard}>
            <View style={styles.ticketHead}>
              <View style={styles.badgeCluster}>
                <ShieldAlert size={18} color={waConfigured ? colors.accentVerified : colors.statusWarning} />
                <Text style={[typography.h3, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                  {t('authority.whatsappTitle')}
                </Text>
              </View>
              <Text
                style={[
                  typography.label,
                  { color: waConfigured ? colors.accentVerified : colors.statusWarning, fontFamily: fontFamilies.sans },
                ]}
              >
                {waConfigured ? t('authority.whatsappConfigured') : t('authority.whatsappStandby')}
              </Text>
            </View>
          </SectionCard>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.lg },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  headerActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    minHeight: 44,
    borderRadius: radius.md,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
    minHeight: 42,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  tabRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 4,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: 4,
  },
  tabBtn: {
    paddingHorizontal: 12,
    minHeight: 40,
    borderRadius: radius.sm,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  sectionGap: { gap: spacing.md },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    minHeight: 36,
    borderRadius: radius.pill,
    borderWidth: 1,
    justifyContent: 'center',
  },
  smallChip: {
    paddingHorizontal: 10,
    minHeight: 34,
    borderRadius: radius.md,
    borderWidth: 1,
    justifyContent: 'center',
  },
  ticketCard: { gap: spacing.md },
  ticketHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  badgeCluster: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  controlBlock: {
    gap: 8,
    paddingTop: 4,
  },
  inlineInputs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  input: {
    minHeight: 42,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    fontSize: 14,
    fontFamily: fontFamilies.sans,
  },
  thumb: {
    width: '100%',
    height: 190,
    borderRadius: radius.md,
  },
  chartsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
});
