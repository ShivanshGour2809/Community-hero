import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RotateCcw } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppShell } from '../src/components/AppShell';
import { NoticeBanner, SectionCard } from '../src/components/CivicBadges';
import { setAppLanguage } from '../src/i18n';
import { useTheme } from '../src/theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../src/theme/tokens';

export default function PrivacySettingsScreen() {
  const { t } = useTranslation();
  const { colors, typography, setPreference } = useTheme();
  const [doneMsg, setDoneMsg] = useState('');

  const handleReset = async () => {
    await setAppLanguage('en');
    await setPreference('light');
    setDoneMsg(t('privacySettings.prefsResetDone'));
  };

  return (
    <AppShell maxWidth={820}>
      <View style={styles.root}>
        <View style={{ gap: 4 }}>
          <Text style={[typography.h1, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
            {t('privacySettings.title')}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
            {t('privacySettings.subtitle')}
          </Text>
        </View>

        {doneMsg ? <NoticeBanner tone="success" message={doneMsg} /> : null}

        <SectionCard style={styles.card}>
          <Text style={[typography.h3, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
            {t('privacySettings.localLangTitle')}
          </Text>
          <Text style={[typography.bodyCompact, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
            {t('privacySettings.localLangDesc')}
          </Text>
        </SectionCard>

        <SectionCard style={styles.card}>
          <Text style={[typography.h3, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
            {t('privacySettings.gpsTitle')}
          </Text>
          <Text style={[typography.bodyCompact, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
            {t('privacySettings.gpsDesc')}
          </Text>
        </SectionCard>

        <Pressable
          onPress={handleReset}
          style={[styles.resetBtn, { borderColor: colors.borderStrong, backgroundColor: colors.bgSurface }]}
        >
          <RotateCcw size={16} color={colors.statusDanger} />
          <Text style={[typography.label, { color: colors.statusDanger, fontFamily: fontFamilies.sans }]}>
            {t('privacySettings.clearPrefsBtn')}
          </Text>
        </Pressable>
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.lg },
  card: { gap: 6 },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    alignSelf: 'flex-start',
  },
});
