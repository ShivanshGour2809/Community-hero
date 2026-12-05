import React, { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Search } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppShell } from '../src/components/AppShell';
import { CivicMap } from '../src/components/CivicMap';
import { complaintsToMarkers } from '../src/components/mapHtml';
import { ComplaintTimeline } from '../src/components/ComplaintTimeline';
import { NoticeBanner, SectionCard, SeverityBadge, StateMessage, StatusBadge } from '../src/components/CivicBadges';
import { resolveMediaUrl } from '../src/services/apiClient';
import { civicService } from '../src/services/civicService';
import { useTheme } from '../src/theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../src/theme/tokens';
import { CivicComplaint, RepairEvidence, StatusHistoryEntry } from '../src/types/civic';

export default function TrackTicketScreen() {
  const { t } = useTranslation();
  const { colors, typography } = useTheme();
  const params = useLocalSearchParams<{ id?: string }>();

  const [queryId, setQueryId] = useState(typeof params.id === 'string' ? params.id : '');
  const [loading, setLoading] = useState(false);
  const [notFoundId, setNotFoundId] = useState('');
  const [complaint, setComplaint] = useState<CivicComplaint | null>(null);
  const [history, setHistory] = useState<StatusHistoryEntry[]>([]);
  const [repairs, setRepairs] = useState<RepairEvidence[]>([]);

  const lookup = useCallback(async (rawId: string) => {
    const clean = rawId.trim();
    if (!clean) return;
    setLoading(true);
    setNotFoundId('');
    setComplaint(null);
    try {
      const res = await civicService.getPublicComplaint(clean);
      setComplaint(res.complaint);
      setHistory(res.history || []);
      setRepairs(res.repairEvidence || []);
    } catch {
      setNotFoundId(clean);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (typeof params.id === 'string' && params.id.trim()) {
      setQueryId(params.id.trim());
      lookup(params.id.trim());
    }
  }, [params.id, lookup]);

  const beforeImg = resolveMediaUrl(complaint?.imageUrl);

  return (
    <AppShell maxWidth={960}>
      <View style={styles.root}>
        <View style={{ gap: 4 }}>
          <Text style={[typography.h1, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
            {t('track.title')}
          </Text>
          <Text style={[typography.bodyCompact, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
            {t('track.subtitle')}
          </Text>
        </View>

        <SectionCard>
          <View style={styles.searchRow}>
            <TextInput
              value={queryId}
              onChangeText={setQueryId}
              onSubmitEditing={() => lookup(queryId)}
              placeholder={t('track.searchPlaceholder')}
              placeholderTextColor={colors.textMuted}
              autoCapitalize="characters"
              style={[
                styles.input,
                { backgroundColor: colors.bgCanvas, borderColor: colors.borderStrong, color: colors.textPrimary },
              ]}
            />
            <Pressable
              onPress={() => lookup(queryId)}
              style={[styles.searchBtn, { backgroundColor: colors.brandPrimary }]}
            >
              <Search size={16} color={colors.brandPrimaryText} />
              <Text style={[typography.label, { color: colors.brandPrimaryText, fontFamily: fontFamilies.sans }]}>
                {t('track.searchBtn')}
              </Text>
            </Pressable>
          </View>
        </SectionCard>

        {loading ? (
          <StateMessage type="loading" title={t('app.loading')} />
        ) : notFoundId ? (
          <StateMessage type="error" title={t('track.notFound', { id: notFoundId })} />
        ) : !complaint ? (
          <StateMessage type="empty" title={t('track.emptyTitle')} message={t('track.emptyBody')} />
        ) : (
          <View style={styles.resultStack}>
            <SectionCard style={styles.card}>
              <View style={styles.headCluster}>
                <Text style={[typography.h2, { color: colors.brandPrimary, fontFamily: fontFamilies.mono }]}>
                  {complaint.complaintId}
                </Text>
                <StatusBadge status={complaint.status} />
                <SeverityBadge severity={complaint.severity} />
              </View>
              <Text style={[typography.body, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                {complaint.description}
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                {t(`categories.${complaint.category}`, { defaultValue: complaint.category })} ·{' '}
                {complaint.address || `${complaint.latitude.toFixed(5)}, ${complaint.longitude.toFixed(5)}`}
              </Text>

              {complaint.masterTicketId ? (
                <NoticeBanner
                  tone="info"
                  message={t('citizen.masterLinked', { id: complaint.masterTicketId })}
                />
              ) : null}

              <CivicMap
                centerLat={complaint.latitude}
                centerLng={complaint.longitude}
                zoom={15}
                height={220}
                markers={complaintsToMarkers([complaint])}
              />
            </SectionCard>

            {beforeImg || repairs.length > 0 ? (
              <SectionCard style={styles.card}>
                <Text style={[typography.h3, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                  {t('track.repairEvidenceTitle')}
                </Text>
                <View style={styles.photoGrid}>
                  {beforeImg ? (
                    <View style={styles.photoCol}>
                      <Text style={[typography.label, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                        {t('track.beforeLabel')}
                      </Text>
                      <Image source={{ uri: beforeImg }} style={styles.photo} resizeMode="cover" />
                    </View>
                  ) : null}
                  {repairs.map((ev) => {
                    const afterImg = resolveMediaUrl(ev.afterImageUrl);
                    return (
                      <View key={ev.evidenceId} style={styles.photoCol}>
                        <Text style={[typography.label, { color: colors.accentVerified, fontFamily: fontFamilies.sans }]}>
                          {t('track.afterLabel')} ({ev.authorityDecision || ev.aiVerification?.statusVerdict || 'Submitted'})
                        </Text>
                        {afterImg ? <Image source={{ uri: afterImg }} style={styles.photo} resizeMode="cover" /> : null}
                        {ev.workerNote ? (
                          <Text style={[typography.caption, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                            {ev.workerNote}
                          </Text>
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              </SectionCard>
            ) : null}

            <SectionCard style={styles.card}>
              <Text style={[typography.h3, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                {t('track.timelineTitle')}
              </Text>
              <ComplaintTimeline history={history} />
            </SectionCard>
          </View>
        )}
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.lg },
  searchRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  input: {
    flex: 1,
    minWidth: 200,
    minHeight: 46,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    fontSize: 15,
    fontFamily: fontFamilies.sans,
  },
  searchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 46,
    paddingHorizontal: 18,
    borderRadius: radius.md,
  },
  resultStack: { gap: spacing.lg },
  card: { gap: spacing.md },
  headCluster: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  photoCol: { flex: 1, minWidth: 240, gap: 6 },
  photo: { width: '100%', height: 200, borderRadius: radius.md },
});
