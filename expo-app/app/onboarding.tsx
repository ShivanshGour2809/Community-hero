import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { ArrowRight, Camera, Layers, ShieldCheck } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { BrandLogo } from '../src/components/BrandLogo';
import { LanguageSwitcher } from '../src/components/LanguageSwitcher';
import { useTheme } from '../src/theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../src/theme/tokens';

const ONBOARDING_KEY = 'community_hero_onboarding_seen';

export default function OnboardingScreen() {
  const { t } = useTranslation();
  const { colors, typography } = useTheme();
  const router = useRouter();
  const [step, setStep] = useState(0);

  const slides = [
    {
      title: t('onboarding.slide1Title'),
      body: t('onboarding.slide1Body'),
      Icon: Camera,
      accent: colors.brandPrimary,
    },
    {
      title: t('onboarding.slide2Title'),
      body: t('onboarding.slide2Body'),
      Icon: Layers,
      accent: colors.statusInfo,
    },
    {
      title: t('onboarding.slide3Title'),
      body: t('onboarding.slide3Body'),
      Icon: ShieldCheck,
      accent: colors.accentVerified,
    },
  ];

  const current = slides[step];
  const Icon = current.Icon;

  const finish = async () => {
    try {
      await AsyncStorage.setItem(ONBOARDING_KEY, '1');
    } catch {
      // ignore
    }
    router.replace('/');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bgCanvas }]}>
      <View style={styles.topBar}>
        <BrandLogo size={32} />
        <View style={styles.topRight}>
          <LanguageSwitcher variant="compact" />
          <Pressable onPress={finish} style={styles.skipBtn}>
            <Text style={[typography.label, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
              {t('onboarding.skip')}
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline }]}>
        <View style={[styles.iconCircle, { backgroundColor: colors.bgSurfaceTint }]}>
          <Icon size={34} color={current.accent} />
        </View>
        <Text style={[typography.caption, { color: colors.textMuted, fontFamily: fontFamilies.sans }]}>
          {t('onboarding.stepLabel', { current: step + 1, total: slides.length })}
        </Text>
        <Text style={[typography.h1, { color: colors.textPrimary, textAlign: 'center', fontFamily: fontFamilies.sans }]}>
          {current.title}
        </Text>
        <Text
          style={[
            typography.body,
            { color: colors.textSecondary, textAlign: 'center', maxWidth: 440, fontFamily: fontFamilies.sans },
          ]}
        >
          {current.body}
        </Text>

        <View style={styles.dots}>
          {slides.map((_, idx) => (
            <View
              key={idx}
              style={[
                styles.dot,
                {
                  width: idx === step ? 24 : 8,
                  backgroundColor: idx === step ? colors.brandPrimary : colors.borderStrong,
                },
              ]}
            />
          ))}
        </View>
      </View>

      <View style={styles.bottomActions}>
        {step < slides.length - 1 ? (
          <Pressable
            onPress={() => setStep((s) => s + 1)}
            style={[styles.primaryBtn, { backgroundColor: colors.brandPrimary }]}
          >
            <Text style={[typography.label, { color: colors.brandPrimaryText, fontFamily: fontFamilies.sans }]}>
              {t('onboarding.next')}
            </Text>
            <ArrowRight size={17} color={colors.brandPrimaryText} />
          </Pressable>
        ) : (
          <Pressable
            onPress={finish}
            style={[styles.primaryBtn, { backgroundColor: colors.brandPrimary }]}
          >
            <Text style={[typography.label, { color: colors.brandPrimaryText, fontFamily: fontFamilies.sans }]}>
              {t('onboarding.getStarted')}
            </Text>
            <ArrowRight size={17} color={colors.brandPrimaryText} />
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.xl,
    justifyContent: 'space-between',
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  skipBtn: {
    minHeight: 44,
    paddingHorizontal: 10,
    justifyContent: 'center',
  },
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.xxxl,
    alignItems: 'center',
    gap: spacing.lg,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 99,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dots: {
    flexDirection: 'row',
    gap: 6,
    marginTop: spacing.xs,
  },
  dot: {
    height: 8,
    borderRadius: 99,
  },
  bottomActions: {
    gap: spacing.md,
  },
  primaryBtn: {
    minHeight: 50,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});
