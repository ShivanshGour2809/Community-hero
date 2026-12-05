import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ExternalLink, RefreshCw } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppShell } from '../../src/components/AppShell';
import { CivicMap } from '../../src/components/CivicMap';
import { complaintsToMarkers } from '../../src/components/mapHtml';
import { SectionCard, SeverityBadge, StateMessage, StatusBadge } from '../../src/components/CivicBadges';
import { civicService, COMPLAINT_CATEGORIES } from '../../src/services/civicService';
import { useTheme } from '../../src/theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../../src/theme/tokens';
import { CivicComplaint } from '../../src/types/civic';

export default function ExploreMapScreen() {
  const { t } = useTranslation();
  const { colors, typography } = useTheme();
  const router = useRouter();

  const [complaints, setComplaints] = useState<CivicComplaint[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const loadMap = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await civicService.getMapComplaints();
      setComplaints(res.complaints || []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('app.offlineBanner'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadMap();
  }, [loadMap]);

  const visibleComplaints = useMemo(() => {
    if (selectedCategory === 'ALL') return complaints;
    return complaints.filter((c) => c.category === selectedCategory);
  }, [complaints, selectedCategory]);

  const center = visibleComplaints[0]
    ? { lat: visibleComplaints[0].latitude, lng: visibleComplaints[0].longitude }
    : { lat: 19.076, lng: 72.8777 };

  return (
    <AppShell>
      <View style={styles.root}>
        <View style={styles.headRow}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[typography.h1, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
              {t('mapScreen.title')}
            </Text>
            <Text style={[typography.bodyCompact, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
              {t('mapScreen.subtitle')}
            </Text>
          </View>
          <Pressable
            onPress={loadMap}
            style={[styles.refreshBtn, { borderColor: colors.borderHairline, backgroundColor: colors.bgSurface }]}
          >
            <RefreshCw size={15} color={colors.textPrimary} />
            <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
              {t('citizen.refreshBtn')}
            </Text>
          </Pressable>
        </View>

        <View style={styles.filterRow}>
          {['ALL', ...COMPLAINT_CATEGORIES].map((cat) => {
            const active = selectedCategory === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => setSelectedCategory(cat)}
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
                  {cat === 'ALL' ? t('mapScreen.filterAll') : t(`categories.${cat}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {loading ? (
          <StateMessage type="loading" title={t('app.loading')} />
        ) : errorMsg ? (
          <StateMessage type="error" title={errorMsg} onAction={loadMap} />
        ) : (
          <>
            <CivicMap
              centerLat={center.lat}
              centerLng={center.lng}
              height={380}
              markers={complaintsToMarkers(visibleComplaints)}
              onSelectMarker={(id) => router.push(`/track?id=${encodeURIComponent(id)}`)}
            />

            {visibleComplaints.length === 0 ? (
              <StateMessage type="empty" title={t('citizen.emptyTitle')} />
            ) : (
              <View style={styles.list}>
                {visibleComplaints.map((c) => (
                  <SectionCard key={c.complaintId} style={styles.itemCard}>
                    <View style={styles.itemTop}>
                      <View style={styles.badges}>
                        <Text style={[typography.label, { color: colors.brandPrimary, fontFamily: fontFamilies.mono }]}>
                          {c.complaintId}
                        </Text>
                        <StatusBadge status={c.status} />
                        <SeverityBadge severity={c.severity} />
                      </View>
                      <Pressable
                        onPress={() => router.push(`/track?id=${encodeURIComponent(c.complaintId)}`)}
                        style={styles.trackLink}
                      >
                        <Text style={[typography.caption, { color: colors.brandPrimary, fontWeight: '600', fontFamily: fontFamilies.sans }]}>
                          {t('mapScreen.openTracker')}
                        </Text>
                        <ExternalLink size={13} color={colors.brandPrimary} />
                      </Pressable>
                    </View>
                    <Text style={[typography.bodyCompact, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                      {c.description}
                    </Text>
                    <Text style={[typography.caption, { color: colors.textMuted, fontFamily: fontFamilies.sans }]}>
                      {c.address || `${c.latitude.toFixed(5)}, ${c.longitude.toFixed(5)}`}
                    </Text>
                  </SectionCard>
                ))}
              </View>
            )}
          </>
        )}
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.lg },
  headRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 42,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    justifyContent: 'center',
  },
  list: { gap: spacing.md },
  itemCard: { gap: 8 },
  itemTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  badges: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  trackLink: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 36 },
});
