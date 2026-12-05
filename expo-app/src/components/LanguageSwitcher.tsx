import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, ChevronDown, Globe } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { setAppLanguage, SUPPORTED_LANGUAGES, SupportedLanguageCode } from '../i18n';
import { useTheme } from '../theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../theme/tokens';

interface LanguageSwitcherProps {
  variant?: 'compact' | 'list';
}

export function LanguageSwitcher({ variant = 'compact' }: LanguageSwitcherProps) {
  const { i18n, t } = useTranslation();
  const { colors, typography } = useTheme();
  const [modalOpen, setModalOpen] = useState(false);

  const currentLang =
    SUPPORTED_LANGUAGES.find((item) => item.code === i18n.language) || SUPPORTED_LANGUAGES[0];

  const handleSelect = async (code: SupportedLanguageCode) => {
    await setAppLanguage(code);
    setModalOpen(false);
  };

  if (variant === 'list') {
    return (
      <View style={styles.listWrap}>
        {SUPPORTED_LANGUAGES.map((lang) => {
          const active = lang.code === currentLang.code;
          return (
            <Pressable
              key={lang.code}
              onPress={() => handleSelect(lang.code)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[
                styles.listRow,
                {
                  backgroundColor: active ? colors.bgSurfaceTint : colors.bgSurfaceMuted,
                  borderColor: active ? colors.brandPrimary : colors.borderHairline,
                },
              ]}
            >
              <View style={styles.listTextWrap}>
                <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                  {lang.nativeLabel}
                </Text>
                <Text style={[typography.caption, { color: colors.textMuted, fontFamily: fontFamilies.sans }]}>
                  {lang.label}
                </Text>
              </View>
              {active ? <Check size={18} color={colors.brandPrimary} /> : null}
            </Pressable>
          );
        })}
      </View>
    );
  }

  return (
    <>
      <Pressable
        onPress={() => setModalOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${t('nav.language')}: ${currentLang.nativeLabel}`}
        style={[
          styles.compactBtn,
          {
            backgroundColor: colors.bgSurfaceMuted,
            borderColor: colors.borderHairline,
          },
        ]}
      >
        <Globe size={15} color={colors.textSecondary} />
        <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '600', fontFamily: fontFamilies.sans }]}>
          {currentLang.shortCode}
        </Text>
        <ChevronDown size={14} color={colors.textMuted} />
      </Pressable>

      <Modal
        visible={modalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setModalOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setModalOpen(false)}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              styles.modalCard,
              {
                backgroundColor: colors.bgSurface,
                borderColor: colors.borderHairline,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[typography.h3, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                {t('profile.languageSection')}
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 4, fontFamily: fontFamilies.sans }]}>
                {t('profile.languageHelp')}
              </Text>
            </View>

            <View style={styles.listWrap}>
              {SUPPORTED_LANGUAGES.map((lang) => {
                const active = lang.code === currentLang.code;
                return (
                  <Pressable
                    key={lang.code}
                    onPress={() => handleSelect(lang.code)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={[
                      styles.listRow,
                      {
                        backgroundColor: active ? colors.bgSurfaceTint : colors.bgSurfaceMuted,
                        borderColor: active ? colors.brandPrimary : colors.borderHairline,
                      },
                    ]}
                  >
                    <View style={styles.listTextWrap}>
                      <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                        {lang.nativeLabel}
                      </Text>
                      <Text style={[typography.caption, { color: colors.textMuted, fontFamily: fontFamilies.sans }]}>
                        {lang.label}
                      </Text>
                    </View>
                    {active ? <Check size={18} color={colors.brandPrimary} /> : null}
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              onPress={() => setModalOpen(false)}
              style={[styles.closeBtn, { borderColor: colors.borderHairline }]}
            >
              <Text style={[typography.label, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                {t('app.close')}
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  compactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    minHeight: 38,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.xl,
    gap: spacing.md,
  },
  modalHeader: {
    marginBottom: 4,
  },
  listWrap: {
    gap: spacing.sm,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  listTextWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  closeBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    marginTop: spacing.xs,
  },
});
