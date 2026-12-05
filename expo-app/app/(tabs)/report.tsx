import React, { useEffect, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Camera, Cpu, GitMerge, ImagePlus, LocateFixed, Send } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppShell } from '../../src/components/AppShell';
import { CivicMap } from '../../src/components/CivicMap';
import { NoticeBanner, SectionCard, StateMessage } from '../../src/components/CivicBadges';
import { useAuth } from '../../src/context/AuthContext';
import { PickedImageAsset } from '../../src/services/apiClient';
import { civicService, COMPLAINT_CATEGORIES } from '../../src/services/civicService';
import { useTheme } from '../../src/theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../../src/theme/tokens';
import { AIAnalysisResult, DuplicateReport } from '../../src/types/civic';

export default function ReportIssueScreen() {
  const { t } = useTranslation();
  const { colors, typography } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const { category: initialCategoryParam, description: initialDescParam } =
    useLocalSearchParams<{ category?: string; description?: string }>();

  const [description, setDescription] = useState(
    typeof initialDescParam === 'string' ? initialDescParam : ''
  );
  const [category, setCategory] = useState<string>(
    initialCategoryParam &&
      (COMPLAINT_CATEGORIES as readonly string[]).includes(initialCategoryParam)
      ? initialCategoryParam
      : 'Roads'
  );

  useEffect(() => {
    if (
      initialCategoryParam &&
      (COMPLAINT_CATEGORIES as readonly string[]).includes(initialCategoryParam)
    ) {
      setCategory(initialCategoryParam);
    }
    if (typeof initialDescParam === 'string' && initialDescParam.trim()) {
      setDescription(initialDescParam);
    }
  }, [initialCategoryParam, initialDescParam]);
  const [address, setAddress] = useState('');
  const [latStr, setLatStr] = useState('22.7196');
  const [lngStr, setLngStr] = useState('75.8577');
  const [photo, setPhoto] = useState<PickedImageAsset | null>(null);

  const [gpsBusy, setGpsBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [dupBusy, setDupBusy] = useState(false);
  const [submitBusy, setSubmitBusy] = useState(false);

  const [aiResult, setAiResult] = useState<AIAnalysisResult | null>(null);
  const [dupResult, setDupResult] = useState<DuplicateReport | null>(null);
  const [banner, setBanner] = useState<{ tone: 'success' | 'danger' | 'warning' | 'info'; text: string } | null>(null);

  const latNum = Number.parseFloat(latStr) || 22.7196;
  const lngNum = Number.parseFloat(lngStr) || 75.8577;

  const handleDetectGps = async () => {
    setBanner(null);
    setGpsBusy(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setBanner({ tone: 'warning', text: t('report.errorPermissionGps') });
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setLatStr(pos.coords.latitude.toFixed(6));
      setLngStr(pos.coords.longitude.toFixed(6));
    } catch {
      setBanner({ tone: 'warning', text: t('report.errorPermissionGps') });
    } finally {
      setGpsBusy(false);
    }
  };

  const handlePickPhoto = async (fromCamera: boolean) => {
    setBanner(null);
    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (!result.canceled && result.assets?.[0]) {
      const asset = result.assets[0];
      setPhoto({
        uri: asset.uri,
        fileName: asset.fileName || `issue_${Date.now()}.jpg`,
        mimeType: asset.mimeType || 'image/jpeg',
        file: (asset as unknown as { file?: File }).file,
      });
    }
  };

  const handleRunAI = async () => {
    setBanner(null);
    if (description.trim().length < 10) {
      setBanner({ tone: 'danger', text: t('report.errorNoDescription') });
      return;
    }
    setAiBusy(true);
    try {
      const res = await civicService.analyzeComplaintAI({
        description: description.trim(),
        categoryHint: category,
        image: photo,
      });
      setAiResult(res.analysis);
      if (COMPLAINT_CATEGORIES.includes(res.analysis.suggestedCategory as (typeof COMPLAINT_CATEGORIES)[number])) {
        setCategory(res.analysis.suggestedCategory);
      }
    } catch (err) {
      setBanner({ tone: 'danger', text: err instanceof Error ? err.message : 'AI analysis unavailable' });
    } finally {
      setAiBusy(false);
    }
  };

  const handleCheckDuplicates = async () => {
    setBanner(null);
    if (description.trim().length < 10) {
      setBanner({ tone: 'danger', text: t('report.errorNoDescription') });
      return;
    }
    setDupBusy(true);
    try {
      const res = await civicService.checkDuplicates({
        description: description.trim(),
        latitude: latNum,
        longitude: lngNum,
        category,
      });
      setDupResult(res);
    } catch (err) {
      setBanner({ tone: 'danger', text: err instanceof Error ? err.message : 'Duplicate check failed' });
    } finally {
      setDupBusy(false);
    }
  };

  const handleSubmit = async () => {
    setBanner(null);
    if (description.trim().length < 10) {
      setBanner({ tone: 'danger', text: t('report.errorNoDescription') });
      return;
    }
    setSubmitBusy(true);
    try {
      let uploadedUrl: string | undefined;
      if (photo) {
        const upRes = await civicService.uploadImage(photo, 'complaints');
        uploadedUrl = upRes.imageUrl;
      }
      const res = await civicService.createComplaint({
        description: description.trim(),
        category,
        latitude: latNum,
        longitude: lngNum,
        address: address.trim(),
        imageUrl: uploadedUrl,
        aiAnalysis: aiResult,
      });
      setBanner({
        tone: 'success',
        text: t('report.submitSuccess', { id: res.complaint.complaintId }),
      });
      setDescription('');
      setAddress('');
      setPhoto(null);
      setAiResult(null);
      setDupResult(null);
    } catch (err) {
      setBanner({ tone: 'danger', text: err instanceof Error ? err.message : t('report.errorUploadFailed') });
    } finally {
      setSubmitBusy(false);
    }
  };

  const inputStyle = [
    styles.input,
    { backgroundColor: colors.bgCanvas, borderColor: colors.borderStrong, color: colors.textPrimary },
  ];

  return (
    <AppShell maxWidth={920}>
      <View style={styles.root}>
        <View style={{ gap: 4 }}>
          <Text style={[typography.h1, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
            {t('report.title')}
          </Text>
          <Text style={[typography.bodyCompact, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
            {t('report.subtitle')}
          </Text>
        </View>

        {!user ? (
          <StateMessage
            type="empty"
            title={t('report.signInRequiredTitle')}
            message={t('report.signInRequiredBody')}
            actionLabel={t('report.signInCta')}
            onAction={() => router.push('/auth')}
          />
        ) : (
          <SectionCard style={styles.formCard}>
            {banner ? <NoticeBanner tone={banner.tone} message={banner.text} /> : null}

            <View style={styles.field}>
              <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                {t('report.descriptionLabel')}
              </Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                placeholder={t('report.descriptionPlaceholder')}
                placeholderTextColor={colors.textMuted}
                style={[...inputStyle, styles.textarea]}
              />
            </View>

            <View style={styles.field}>
              <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                {t('report.categoryLabel')}
              </Text>
              <View style={styles.chipRow}>
                {COMPLAINT_CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => setCategory(cat)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.brandPrimary : colors.bgSurfaceMuted,
                          borderColor: active ? colors.brandPrimary : colors.borderHairline,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          typography.caption,
                          { color: active ? colors.brandPrimaryText : colors.textPrimary, fontWeight: '600', fontFamily: fontFamilies.sans },
                        ]}
                      >
                        {t(`categories.${cat}`)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.field}>
              <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                {t('report.addressLabel')}
              </Text>
              <TextInput
                value={address}
                onChangeText={setAddress}
                placeholder={t('report.addressPlaceholder')}
                placeholderTextColor={colors.textMuted}
                style={inputStyle}
              />
            </View>

            <View style={styles.field}>
              <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                {t('report.photoLabel')}
              </Text>
              <View style={styles.btnRow}>
                <Pressable
                  onPress={() => handlePickPhoto(false)}
                  style={[styles.secondaryBtn, { borderColor: colors.borderStrong, backgroundColor: colors.bgSurfaceMuted }]}
                >
                  <ImagePlus size={16} color={colors.textPrimary} />
                  <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                    {t('report.photoUploadBtn')}
                  </Text>
                </Pressable>
                {Platform.OS !== 'web' ? (
                  <Pressable
                    onPress={() => handlePickPhoto(true)}
                    style={[styles.secondaryBtn, { borderColor: colors.borderStrong, backgroundColor: colors.bgSurfaceMuted }]}
                  >
                    <Camera size={16} color={colors.textPrimary} />
                    <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                      {t('report.photoCameraBtn')}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
              {photo ? (
                <Image source={{ uri: photo.uri }} style={styles.photoPreview} resizeMode="cover" />
              ) : null}
            </View>

            <View style={styles.field}>
              <View style={styles.gpsHead}>
                <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                  {t('report.locationLabel')}
                </Text>
                <Pressable
                  onPress={handleDetectGps}
                  disabled={gpsBusy}
                  style={[styles.gpsBtn, { backgroundColor: colors.bgSurfaceTint, borderColor: colors.statusInfoBorder }]}
                >
                  <LocateFixed size={15} color={colors.brandPrimary} />
                  <Text style={[typography.caption, { color: colors.brandPrimary, fontWeight: '700', fontFamily: fontFamilies.sans }]}>
                    {gpsBusy ? t('report.detectingGps') : t('report.detectGpsBtn')}
                  </Text>
                </Pressable>
              </View>

              <CivicMap
                centerLat={latNum}
                centerLng={lngNum}
                height={240}
                pickerMode
                selectedLat={latNum}
                selectedLng={lngNum}
                onSelectLocation={({ latitude, longitude }) => {
                  setLatStr(String(latitude));
                  setLngStr(String(longitude));
                }}
              />

              <View style={styles.coordRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.caption, { color: colors.textMuted, marginBottom: 4, fontFamily: fontFamilies.sans }]}>
                    {t('report.latLabel')}
                  </Text>
                  <TextInput value={latStr} onChangeText={setLatStr} keyboardType="numeric" style={inputStyle} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.caption, { color: colors.textMuted, marginBottom: 4, fontFamily: fontFamilies.sans }]}>
                    {t('report.lngLabel')}
                  </Text>
                  <TextInput value={lngStr} onChangeText={setLngStr} keyboardType="numeric" style={inputStyle} />
                </View>
              </View>
            </View>

            <View style={styles.btnRow}>
              <Pressable
                onPress={handleRunAI}
                disabled={aiBusy}
                style={[styles.secondaryBtn, { borderColor: colors.borderStrong, backgroundColor: colors.bgSurfaceMuted }]}
              >
                <Cpu size={16} color={colors.brandPrimary} />
                <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                  {aiBusy ? t('report.aiRunning') : t('report.aiPreviewBtn')}
                </Text>
              </Pressable>
              <Pressable
                onPress={handleCheckDuplicates}
                disabled={dupBusy}
                style={[styles.secondaryBtn, { borderColor: colors.borderStrong, backgroundColor: colors.bgSurfaceMuted }]}
              >
                <GitMerge size={16} color={colors.accentVerified} />
                <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                  {dupBusy ? t('report.duplicateChecking') : t('report.duplicateCheckBtn')}
                </Text>
              </Pressable>
            </View>

            {aiResult ? (
              <NoticeBanner
                tone="info"
                title={`${t('report.aiCardTitle')} (${aiResult.aiSource})`}
                message={`${t('report.aiCategory')}: ${aiResult.suggestedCategory} · ${t('report.aiSeverity')}: ${aiResult.severity} — ${aiResult.shortExplanation}\n${t('report.aiDisclaimer')}`}
              />
            ) : null}

            {dupResult ? (
              <NoticeBanner
                tone={dupResult.isDuplicateDetected ? 'warning' : 'success'}
                title={dupResult.isDuplicateDetected ? t('report.duplicateWarningTitle') : undefined}
                message={dupResult.message}
              />
            ) : null}

            <Pressable
              onPress={handleSubmit}
              disabled={submitBusy}
              style={({ pressed }) => [
                styles.submitBtn,
                {
                  backgroundColor: submitBusy
                    ? colors.borderStrong
                    : pressed
                      ? colors.brandPrimaryPressed
                      : colors.brandPrimary,
                },
              ]}
            >
              <Send size={16} color={colors.brandPrimaryText} />
              <Text style={[typography.label, { color: colors.brandPrimaryText, fontFamily: fontFamilies.sans }]}>
                {submitBusy ? t('report.submitting') : t('report.submitBtn')}
              </Text>
            </Pressable>
          </SectionCard>
        )}
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.lg },
  formCard: { gap: spacing.lg },
  field: { gap: 8 },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontFamily: fontFamilies.sans,
  },
  textarea: { minHeight: 110 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    justifyContent: 'center',
  },
  btnRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  photoPreview: { width: '100%', height: 200, borderRadius: radius.md, marginTop: 4 },
  gpsHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  coordRow: { flexDirection: 'row', gap: spacing.md },
  submitBtn: {
    minHeight: 50,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: spacing.xs,
  },
});
