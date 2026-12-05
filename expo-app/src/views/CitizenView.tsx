import React, { useCallback, useEffect, useState } from 'react';
import { Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  Copy,
  ExternalLink,
  FileText,
  Layers,
  Plus,
  RefreshCw,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import {
  NoticeBanner,
  SectionCard,
  SeverityBadge,
  StateMessage,
  StatusBadge,
} from '../components/CivicBadges';
import { useAuth } from '../context/AuthContext';
import { resolveMediaUrl } from '../services/apiClient';
import { civicService } from '../services/civicService';
import { useTheme } from '../theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../theme/tokens';
import { CivicComplaint, RTIDraftResponse } from '../types/civic';

export function CitizenView() {
  const { t } = useTranslation();
  const { colors, typography } = useTheme();
  const { user } = useAuth();
  const router = useRouter();

  const [complaints, setComplaints] = useState<CivicComplaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [rtiDraft, setRtiDraft] = useState<RTIDraftResponse | null>(null);
  const [rtiBusyId, setRtiBusyId] = useState<string | null>(null);
  const [copiedRti, setCopiedRti] = useState(false);

  const loadComplaints = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await civicService.getComplaints();
      setComplaints(res.complaints || []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('app.offlineBanner'));
    } finally {
      setLoading(false);
    }
  }, [t, user]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  const handleRti = async (complaintId: string) => {
    setRtiBusyId(complaintId);
    setCopiedRti(false);
    try {
      const res = await civicService.generateRtiDraft(complaintId);
      setRtiDraft(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to generate RTI draft.');
    } finally {
      setRtiBusyId(null);
    }
  };

  const handleCopyRti = async () => {
    if (!rtiDraft?.draftText) return;
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(rtiDraft.draftText);
      setCopiedRti(true);
    }
  };

  if (!user) {
    return (
      <StateMessage
        type="empty"
        title={t('report.signInRequiredTitle')}
        message={t('report.signInRequiredBody')}
        actionLabel={t('report.signInCta')}
        onAction={() => router.push('/auth')}
      />
    );
  }

  const totalCount = complaints.length;
  const resolvedCount = complaints.filter((c) => c.status === 'Resolved').length;
  const activeCount = complaints.filter((c) => c.status !== 'Resolved' && c.status !== 'Rejected').length;
  const overdueCount = complaints.filter((c) => c.isOverdue && c.status !== 'Resolved').length;

  return (
    <View style={styles.root}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[typography.h1, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
            {t('citizen.title')}
          </Text>
          <Text style={[typography.bodyCompact, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
            {t('citizen.subtitle')}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            onPress={loadComplaints}
            style={[styles.secondaryBtn, { borderColor: colors.borderHairline, backgroundColor: colors.bgSurface }]}
          >
            <RefreshCw size={15} color={colors.textPrimary} />
            <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
              {t('citizen.refreshBtn')}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/(tabs)/report')}
            style={[styles.primaryBtn, { backgroundColor: colors.brandPrimary }]}
          >
            <Plus size={16} color={colors.brandPrimaryText} />
            <Text style={[typography.label, { color: colors.brandPrimaryText, fontFamily: fontFamilies.sans }]}>
              {t('citizen.newComplaintBtn')}
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.kpiRow}>
        <KpiCard label={t('citizen.summaryTotal')} value={totalCount} color={colors.textPrimary} />
        <KpiCard label={t('citizen.summaryActive')} value={activeCount} color={colors.brandPrimary} />
        <KpiCard label={t('citizen.summaryResolved')} value={resolvedCount} color={colors.accentVerified} />
        <KpiCard label={t('citizen.summaryOverdue')} value={overdueCount} color={colors.statusDanger} />
      </View>

      {errorMsg ? <NoticeBanner tone="danger" message={errorMsg} /> : null}

      {loading ? (
        <StateMessage type="loading" title={t('app.loading')} />
      ) : complaints.length === 0 ? (
        <StateMessage
          type="empty"
          title={t('citizen.emptyTitle')}
          message={t('citizen.emptyBody')}
          actionLabel={t('citizen.newComplaintBtn')}
          onAction={() => router.push('/(tabs)/report')}
        />
      ) : (
        <View style={styles.list}>
          {complaints.map((c) => {
            const mediaUri = resolveMediaUrl(c.imageUrl);
            return (
              <SectionCard key={c.complaintId} style={styles.ticketCard}>
                <View style={styles.ticketTop}>
                  <View style={styles.badgeCluster}>
                    <Text
                      style={[
                        typography.label,
                        { color: colors.brandPrimary, fontFamily: fontFamilies.mono, fontVariant: ['tabular-nums'] },
                      ]}
                    >
                      {c.complaintId}
                    </Text>
                    <StatusBadge status={c.status} />
                    <SeverityBadge severity={c.severity} />
                    {c.isOverdue && c.status !== 'Resolved' ? (
                      <View style={[styles.overduePill, { backgroundColor: colors.statusDangerBg, borderColor: colors.statusDangerBorder }]}>
                        <AlertTriangle size={12} color={colors.statusDanger} />
                        <Text style={[typography.caption, { color: colors.statusDanger, fontWeight: '700', fontFamily: fontFamilies.sans }]}>
                          {t('citizen.overdueTag')}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={[typography.caption, { color: colors.textMuted, fontFamily: fontFamilies.sans }]}>
                    {t(`categories.${c.category}`, { defaultValue: c.category })}
                  </Text>
                </View>

                <Text style={[typography.body, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                  {c.description}
                </Text>

                {mediaUri ? (
                  <Image source={{ uri: mediaUri }} style={styles.thumb} resizeMode="cover" />
                ) : null}

                {c.masterTicketId ? (
                  <NoticeBanner
                    tone="info"
                    message={t('citizen.masterLinked', { id: c.masterTicketId })}
                  />
                ) : null}

                <View style={styles.metaFooter}>
                  <Text style={[typography.caption, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                    {c.address || `${c.latitude.toFixed(4)}, ${c.longitude.toFixed(4)}`}
                  </Text>
                  <Text style={[typography.caption, { color: colors.textMuted, fontFamily: fontFamilies.sans }]}>
                    {t('citizen.submittedOn')}: {new Date(c.createdAt).toLocaleDateString()}
                    {c.deadline ? ` · ${t('citizen.deadline')}: ${new Date(c.deadline).toLocaleDateString()}` : ''}
                  </Text>
                </View>

                <View style={styles.cardActions}>
                  <Pressable
                    onPress={() => router.push(`/track?id=${encodeURIComponent(c.complaintId)}`)}
                    style={[styles.secondaryBtn, { borderColor: colors.borderHairline, backgroundColor: colors.bgSurfaceMuted }]}
                  >
                    <ExternalLink size={14} color={colors.textPrimary} />
                    <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '600', fontFamily: fontFamilies.sans }]}>
                      {t('citizen.viewPublicBtn')}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => handleRti(c.complaintId)}
                    disabled={rtiBusyId === c.complaintId}
                    style={[styles.secondaryBtn, { borderColor: colors.borderHairline, backgroundColor: colors.bgSurfaceMuted }]}
                  >
                    <FileText size={14} color={colors.brandPrimary} />
                    <Text style={[typography.caption, { color: colors.brandPrimary, fontWeight: '600', fontFamily: fontFamilies.sans }]}>
                      {t('citizen.generateRtiBtn')}
                    </Text>
                  </Pressable>
                </View>
              </SectionCard>
            );
          })}
        </View>
      )}

      <Modal visible={Boolean(rtiDraft)} transparent animationType="fade" onRequestClose={() => setRtiDraft(null)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalBox, { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline }]}>
            <View style={styles.modalHeader}>
              <Layers size={18} color={colors.brandPrimary} />
              <Text style={[typography.h3, { color: colors.textPrimary, flex: 1, fontFamily: fontFamilies.sans }]}>
                {t('citizen.rtiModalTitle')}
              </Text>
            </View>
            <NoticeBanner tone="warning" message={t('citizen.rtiWarning')} />
            <ScrollView style={[styles.rtiScroll, { backgroundColor: colors.bgCanvas, borderColor: colors.borderHairline }]}>
              <Text selectable style={{ color: colors.textPrimary, fontFamily: fontFamilies.mono, fontSize: 12.5, lineHeight: 19 }}>
                {rtiDraft?.draftText}
              </Text>
            </ScrollView>
            <View style={styles.modalFooter}>
              {Platform.OS === 'web' ? (
                <Pressable
                  onPress={handleCopyRti}
                  style={[styles.secondaryBtn, { borderColor: colors.borderHairline, backgroundColor: colors.bgSurfaceMuted }]}
                >
                  <Copy size={14} color={colors.textPrimary} />
                  <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                    {copiedRti ? t('app.copied') : t('app.copy')}
                  </Text>
                </Pressable>
              ) : null}
              <Pressable
                onPress={() => setRtiDraft(null)}
                style={[styles.primaryBtn, { backgroundColor: colors.brandPrimary }]}
              >
                <Text style={[typography.label, { color: colors.brandPrimaryText, fontFamily: fontFamilies.sans }]}>
                  {t('app.close')}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function KpiCard({ label, value, color }: { label: string; value: number; color: string }) {
  const { colors, typography } = useTheme();
  return (
    <SectionCard style={styles.kpiCard}>
      <Text style={[typography.caption, { color: colors.textMuted, fontFamily: fontFamilies.sans }]}>
        {label}
      </Text>
      <Text
        style={[
          typography.h1,
          { color, fontFamily: fontFamilies.sans, fontVariant: ['tabular-nums'] },
        ]}
      >
        {value}
      </Text>
    </SectionCard>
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
  kpiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  kpiCard: {
    flex: 1,
    minWidth: 140,
    gap: 4,
  },
  list: { gap: spacing.md },
  ticketCard: { gap: spacing.md },
  ticketTop: {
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
  overduePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  thumb: {
    width: '100%',
    height: 180,
    borderRadius: radius.md,
  },
  metaFooter: {
    gap: 2,
  },
  cardActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalBox: {
    width: '100%',
    maxWidth: 680,
    maxHeight: '85%',
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.xl,
    gap: spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rtiScroll: {
    maxHeight: 340,
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
});
