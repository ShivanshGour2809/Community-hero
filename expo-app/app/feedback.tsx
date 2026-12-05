import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Send, Star } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppShell } from '../src/components/AppShell';
import { NoticeBanner, SectionCard } from '../src/components/CivicBadges';
import { civicService } from '../src/services/civicService';
import { useTheme } from '../src/theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../src/theme/tokens';

export default function FeedbackScreen() {
  const { t } = useTranslation();
  const { colors, typography } = useTheme();

  const [rating, setRating] = useState(5);
  const [categoryKey, setCategoryKey] = useState('catUsability');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  const areaKeys = ['catUsability', 'catLanguage', 'catAi', 'catPerformance'] as const;

  const handleSubmit = async () => {
    setBanner(null);
    if (message.trim().length < 5) {
      setBanner({ tone: 'danger', text: t('contact.errorMsg') });
      return;
    }
    setBusy(true);
    try {
      const res = await civicService.submitFeedback({
        rating,
        category: t(`feedback.${categoryKey}`),
        message: message.trim(),
        email: email.trim() || undefined,
      });
      setBanner({ tone: 'success', text: t('feedback.successMsg', { id: res.feedback.feedbackId }) });
      setMessage('');
    } catch (err) {
      setBanner({ tone: 'danger', text: err instanceof Error ? err.message : 'Unable to send feedback' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell maxWidth={720}>
      <View style={styles.root}>
        <View style={{ gap: 4 }}>
          <Text style={[typography.h1, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
            {t('feedback.title')}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
            {t('feedback.subtitle')}
          </Text>
        </View>

        <SectionCard style={styles.card}>
          {banner ? <NoticeBanner tone={banner.tone} message={banner.text} /> : null}

          <View style={styles.field}>
            <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
              {t('feedback.ratingLabel')}
            </Text>
            <View style={styles.row}>
              {[1, 2, 3, 4, 5].map((val) => {
                const active = val <= rating;
                return (
                  <Pressable
                    key={val}
                    onPress={() => setRating(val)}
                    accessibilityRole="button"
                    accessibilityLabel={`${val} / 5`}
                    style={[
                      styles.starBtn,
                      {
                        borderColor: active ? colors.brandPrimary : colors.borderHairline,
                        backgroundColor: active ? colors.bgSurfaceTint : colors.bgSurfaceMuted,
                      },
                    ]}
                  >
                    <Star
                      size={18}
                      color={active ? colors.brandPrimary : colors.textMuted}
                      fill={active ? colors.brandPrimary : 'transparent'}
                    />
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.field}>
            <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
              {t('feedback.categoryLabel')}
            </Text>
            <View style={styles.row}>
              {areaKeys.map((k) => {
                const active = categoryKey === k;
                return (
                  <Pressable
                    key={k}
                    onPress={() => setCategoryKey(k)}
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
                      {t(`feedback.${k}`)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.field}>
            <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
              {t('feedback.messageLabel')}
            </Text>
            <TextInput
              value={message}
              onChangeText={setMessage}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              placeholder={t('feedback.messagePlaceholder')}
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                styles.textarea,
                { backgroundColor: colors.bgCanvas, borderColor: colors.borderStrong, color: colors.textPrimary },
              ]}
            />
          </View>

          <View style={styles.field}>
            <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
              {t('feedback.emailLabel')}
            </Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder={t('contact.emailPlaceholder')}
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                { backgroundColor: colors.bgCanvas, borderColor: colors.borderStrong, color: colors.textPrimary },
              ]}
            />
          </View>

          <Pressable
            onPress={handleSubmit}
            disabled={busy}
            style={[styles.submitBtn, { backgroundColor: busy ? colors.borderStrong : colors.brandPrimary }]}
          >
            <Send size={16} color={colors.brandPrimaryText} />
            <Text style={[typography.label, { color: colors.brandPrimaryText, fontFamily: fontFamilies.sans }]}>
              {t('feedback.submitBtn')}
            </Text>
          </Pressable>
        </SectionCard>
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.lg },
  card: { gap: spacing.lg },
  field: { gap: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  starBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    justifyContent: 'center',
  },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontFamily: fontFamilies.sans,
  },
  textarea: { minHeight: 112 },
  submitBtn: {
    minHeight: 48,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});
