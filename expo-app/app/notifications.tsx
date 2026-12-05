import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, Check, RefreshCw } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppShell } from '../src/components/AppShell';
import { NoticeBanner, SectionCard, StateMessage } from '../src/components/CivicBadges';
import { useAuth } from '../src/context/AuthContext';
import { civicService } from '../src/services/civicService';
import { useTheme } from '../src/theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../src/theme/tokens';
import { CivicNotification } from '../src/types/civic';

export default function NotificationsScreen() {
  const { t } = useTranslation();
  const { colors, typography } = useTheme();
  const { user } = useAuth();
  const router = useRouter();

  const [items, setItems] = useState<CivicNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await civicService.getNotifications();
      setItems(res.notifications || []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('app.offlineBanner'));
    } finally {
      setLoading(false);
    }
  }, [t, user]);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id: string) => {
    try {
      await civicService.markNotificationRead(id);
      setItems((prev) => prev.map((n) => (n.notificationId === id ? { ...n, read: true } : n)));
    } catch {
      // ignore transient error
    }
  };

  return (
    <AppShell maxWidth={820}>
      <View style={styles.root}>
        <View style={styles.headRow}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[typography.h1, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
              {t('notifications.title')}
            </Text>
            <Text style={[typography.bodyCompact, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
              {t('notifications.subtitle')}
            </Text>
          </View>
          {user ? (
            <Pressable
              onPress={load}
              style={[styles.refreshBtn, { borderColor: colors.borderHairline, backgroundColor: colors.bgSurface }]}
            >
              <RefreshCw size={15} color={colors.textPrimary} />
            </Pressable>
          ) : null}
        </View>

        {!user ? (
          <StateMessage
            type="empty"
            title={t('report.signInRequiredTitle')}
            message={t('report.signInRequiredBody')}
            actionLabel={t('report.signInCta')}
            onAction={() => router.push('/auth')}
          />
        ) : loading ? (
          <StateMessage type="loading" title={t('app.loading')} />
        ) : errorMsg ? (
          <NoticeBanner tone="danger" message={errorMsg} />
        ) : items.length === 0 ? (
          <StateMessage
            type="empty"
            title={t('notifications.emptyTitle')}
            message={t('notifications.emptyBody')}
          />
        ) : (
          <View style={styles.list}>
            {items.map((n) => (
              <SectionCard
                key={n.notificationId}
                style={[
                  styles.itemCard,
                  !n.read ? { borderColor: colors.brandPrimary, backgroundColor: colors.bgSurfaceTint } : undefined,
                ]}
              >
                <View style={styles.itemHead}>
                  <View style={styles.titleRow}>
                    <Bell size={16} color={n.read ? colors.textMuted : colors.brandPrimary} />
                    <Text style={[typography.h3, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                      {n.title}
                    </Text>
                  </View>
                  <Text style={[typography.caption, { color: colors.textMuted, fontFamily: fontFamilies.sans }]}>
                    {new Date(n.createdAt).toLocaleString()}
                  </Text>
                </View>
                <Text style={[typography.bodyCompact, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                  {n.message}
                </Text>
                <View style={styles.actions}>
                  {n.complaintId ? (
                    <Pressable
                      onPress={() => router.push(`/track?id=${encodeURIComponent(n.complaintId!)}`)}
                      style={[styles.actionBtn, { borderColor: colors.borderHairline, backgroundColor: colors.bgSurface }]}
                    >
                      <Text style={[typography.caption, { color: colors.brandPrimary, fontWeight: '600', fontFamily: fontFamilies.sans }]}>
                        {n.complaintId}
                      </Text>
                    </Pressable>
                  ) : null}
                  {!n.read ? (
                    <Pressable
                      onPress={() => markRead(n.notificationId)}
                      style={[styles.actionBtn, { borderColor: colors.borderHairline, backgroundColor: colors.bgSurface }]}
                    >
                      <Check size={14} color={colors.accentVerified} />
                      <Text style={[typography.caption, { color: colors.accentVerified, fontWeight: '600', fontFamily: fontFamilies.sans }]}>
                        {t('notifications.markRead')}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              </SectionCard>
            ))}
          </View>
        )}
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.lg },
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  refreshBtn: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: { gap: spacing.md },
  itemCard: { gap: 8 },
  itemHead: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 36,
    paddingHorizontal: 10,
    borderRadius: radius.md,
    borderWidth: 1,
  },
});
