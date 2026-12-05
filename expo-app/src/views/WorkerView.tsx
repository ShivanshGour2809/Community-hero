import React, { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { Camera, RefreshCw, Upload } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import {
  NoticeBanner,
  SectionCard,
  SeverityBadge,
  StateMessage,
  StatusBadge,
} from '../components/CivicBadges';
import { useAuth } from '../context/AuthContext';
import { PickedImageAsset } from '../services/apiClient';
import { civicService } from '../services/civicService';
import { useTheme } from '../theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../theme/tokens';
import { CivicComplaint } from '../types/civic';

export function WorkerView() {
  const { t } = useTranslation();
  const { colors, typography } = useTheme();
  const { user } = useAuth();
  const router = useRouter();

  const [tasks, setTasks] = useState<CivicComplaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPhotos, setSelectedPhotos] = useState<Record<string, PickedImageAsset>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  const loadTasks = useCallback(async () => {
    if (!user || (user.role !== 'worker' && user.role !== 'authority')) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await civicService.getComplaints();
      const all = res.complaints || [];
      setTasks(
        user.role === 'worker'
          ? all.filter((c) => !c.assignedWorkerId || c.assignedWorkerId === user.userId || c.status === 'Assigned' || c.status === 'In Progress')
          : all.filter((c) => c.assignedWorkerId)
      );
    } catch (err) {
      setFeedback({ tone: 'danger', text: err instanceof Error ? err.message : t('app.offlineBanner') });
    } finally {
      setLoading(false);
    }
  }, [t, user]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const pickPhoto = async (complaintId: string) => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (!res.canceled && res.assets?.[0]) {
      const a = res.assets[0];
      setSelectedPhotos((prev) => ({
        ...prev,
        [complaintId]: {
          uri: a.uri,
          fileName: a.fileName || `after_${complaintId}.jpg`,
          mimeType: a.mimeType || 'image/jpeg',
          file: (a as unknown as { file?: File }).file,
        },
      }));
    }
  };

  const handleSubmit = async (complaintId: string) => {
    const photo = selectedPhotos[complaintId];
    if (!photo) {
      setFeedback({ tone: 'danger', text: t('worker.afterPhotoBtn') });
      return;
    }
    setSubmittingId(complaintId);
    setFeedback(null);
    try {
      await civicService.submitRepairEvidence(complaintId, {
        afterImage: photo,
        workerNote: notes[complaintId] || '',
      });
      setFeedback({ tone: 'success', text: `${complaintId}: ${t('worker.proofSuccess')}` });
      await loadTasks();
    } catch (err) {
      setFeedback({ tone: 'danger', text: err instanceof Error ? err.message : t('report.errorUploadFailed') });
    } finally {
      setSubmittingId(null);
    }
  };

  if (!user || (user.role !== 'worker' && user.role !== 'authority')) {
    return (
      <StateMessage
        type="error"
        title={t('worker.forbiddenTitle')}
        message={t('worker.forbiddenBody')}
        actionLabel={t('nav.signIn')}
        onAction={() => router.push('/auth')}
      />
    );
  }

  return (
    <View style={styles.root}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[typography.h1, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
            {t('worker.title')}
          </Text>
          <Text style={[typography.bodyCompact, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
            {t('worker.subtitle')}
          </Text>
        </View>
        <Pressable
          onPress={loadTasks}
          style={[styles.secondaryBtn, { borderColor: colors.borderHairline, backgroundColor: colors.bgSurface }]}
        >
          <RefreshCw size={15} color={colors.textPrimary} />
          <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
            {t('citizen.refreshBtn')}
          </Text>
        </Pressable>
      </View>

      {feedback ? <NoticeBanner tone={feedback.tone} message={feedback.text} /> : null}

      {loading ? (
        <StateMessage type="loading" title={t('app.loading')} />
      ) : tasks.length === 0 ? (
        <StateMessage
          type="empty"
          title={t('worker.assignedEmptyTitle')}
          message={t('worker.assignedEmptyBody')}
        />
      ) : (
        <View style={styles.list}>
          {tasks.map((c) => {
            const photo = selectedPhotos[c.complaintId];
            return (
              <SectionCard key={c.complaintId} style={styles.card}>
                <View style={styles.topRow}>
                  <View style={styles.badges}>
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

                {c.status === 'Resolved' ? (
                  <NoticeBanner tone="success" message={t('statuses.Resolved')} />
                ) : (
                  <View style={styles.actionStack}>
                    <Pressable
                      onPress={() => pickPhoto(c.complaintId)}
                      style={[styles.secondaryBtn, { borderColor: colors.borderHairline, backgroundColor: colors.bgSurfaceMuted, alignSelf: 'flex-start' }]}
                    >
                      <Camera size={15} color={colors.textPrimary} />
                      <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '600', fontFamily: fontFamilies.sans }]}>
                        {t('worker.afterPhotoBtn')}
                      </Text>
                    </Pressable>

                    {photo ? (
                      <Image source={{ uri: photo.uri }} style={styles.preview} resizeMode="cover" />
                    ) : null}

                    <TextInput
                      value={notes[c.complaintId] || ''}
                      onChangeText={(txt) => setNotes((prev) => ({ ...prev, [c.complaintId]: txt }))}
                      placeholder={t('worker.workerNotePlaceholder')}
                      placeholderTextColor={colors.textMuted}
                      style={[
                        styles.input,
                        { backgroundColor: colors.bgCanvas, borderColor: colors.borderStrong, color: colors.textPrimary },
                      ]}
                    />

                    <Pressable
                      onPress={() => handleSubmit(c.complaintId)}
                      disabled={submittingId === c.complaintId}
                      style={[
                        styles.primaryBtn,
                        {
                          backgroundColor:
                            submittingId === c.complaintId ? colors.borderStrong : colors.accentVerified,
                        },
                      ]}
                    >
                      <Upload size={15} color="#FFFFFF" />
                      <Text style={[typography.label, { color: '#FFFFFF', fontFamily: fontFamilies.sans }]}>
                        {submittingId === c.complaintId
                          ? t('worker.submittingProof')
                          : t('worker.submitProofBtn')}
                      </Text>
                    </Pressable>
                  </View>
                )}
              </SectionCard>
            );
          })}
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
  list: { gap: spacing.md },
  card: { gap: spacing.md },
  topRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  actionStack: { gap: spacing.sm },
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
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 14,
    minHeight: 46,
    borderRadius: radius.md,
  },
  preview: {
    width: '100%',
    height: 160,
    borderRadius: radius.md,
  },
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    fontSize: 14,
    fontFamily: fontFamilies.sans,
  },
});
