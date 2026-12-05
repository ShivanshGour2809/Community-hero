import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Send } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { civicService } from '../services/civicService';
import { useTheme } from '../theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../theme/tokens';
import { NoticeBanner, SectionCard } from './CivicBadges';

export function InquiryFormCard({
  category = 'contact',
  title,
  submitLabel,
  successTemplateKey,
}: {
  category?: 'contact' | 'support';
  title: string;
  submitLabel: string;
  successTemplateKey: string;
}) {
  const { t } = useTranslation();
  const { colors, typography } = useTheme();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  const handleSubmit = async () => {
    setFeedback(null);
    if (
      name.trim().length < 2 ||
      !email.includes('@') ||
      subject.trim().length < 3 ||
      message.trim().length < 10
    ) {
      setFeedback({ tone: 'danger', text: t('contact.errorMsg') });
      return;
    }
    setSubmitting(true);
    try {
      const res = await civicService.submitContactInquiry({
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
        category,
      });
      setFeedback({
        tone: 'success',
        text: t(successTemplateKey, { id: res.submission.submissionId }),
      });
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setFeedback({
        tone: 'danger',
        text: err instanceof Error ? err.message : t('contact.errorMsg'),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle = [
    styles.input,
    {
      backgroundColor: colors.bgCanvas,
      borderColor: colors.borderStrong,
      color: colors.textPrimary,
    },
  ];

  return (
    <SectionCard style={styles.card}>
      <Text style={[typography.h2, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
        {title}
      </Text>

      {feedback ? <NoticeBanner tone={feedback.tone} message={feedback.text} /> : null}

      <View style={styles.field}>
        <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
          {t('contact.nameLabel')}
        </Text>
        <TextInput
          nativeID={`${category}-name`}
          value={name}
          onChangeText={setName}
          placeholder={t('contact.namePlaceholder')}
          placeholderTextColor={colors.textMuted}
          style={inputStyle}
        />
      </View>

      <View style={styles.field}>
        <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
          {t('contact.emailLabel')}
        </Text>
        <TextInput
          nativeID={`${category}-email`}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          placeholder={t('contact.emailPlaceholder')}
          placeholderTextColor={colors.textMuted}
          style={inputStyle}
        />
      </View>

      <View style={styles.field}>
        <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
          {t('contact.subjectLabel')}
        </Text>
        <TextInput
          nativeID={`${category}-subject`}
          value={subject}
          onChangeText={setSubject}
          placeholder={t('contact.subjectPlaceholder')}
          placeholderTextColor={colors.textMuted}
          style={inputStyle}
        />
      </View>

      <View style={styles.field}>
        <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
          {t('contact.messageLabel')}
        </Text>
        <TextInput
          nativeID={`${category}-message`}
          value={message}
          onChangeText={setMessage}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          placeholder={t('contact.messagePlaceholder')}
          placeholderTextColor={colors.textMuted}
          style={[...inputStyle, styles.textarea]}
        />
      </View>

      <Pressable
        onPress={handleSubmit}
        disabled={submitting}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.submitBtn,
          {
            backgroundColor: submitting
              ? colors.borderStrong
              : pressed
                ? colors.brandPrimaryPressed
                : colors.brandPrimary,
          },
        ]}
      >
        <Send size={16} color={colors.brandPrimaryText} />
        <Text style={[typography.label, { color: colors.brandPrimaryText, fontFamily: fontFamilies.sans }]}>
          {submitting ? t('contact.submitting') : submitLabel}
        </Text>
      </Pressable>
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.lg,
  },
  field: {
    gap: 6,
  },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 15,
    fontFamily: fontFamilies.sans,
  },
  textarea: {
    minHeight: 112,
  },
  submitBtn: {
    minHeight: 48,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: spacing.xs,
  },
});
