import React, { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { I18nextProvider, useTranslation } from 'react-i18next';
import i18n, { hydrateSavedLanguage } from '../src/i18n';
import { SupportChatWidget } from '../src/components/SupportChatWidget';
import { ThemeProvider, useTheme } from '../src/theme/ThemeContext';
import { AuthProvider } from '../src/context/AuthContext';

function RootNavigator() {
  const { mode, colors } = useTheme();
  const { t } = useTranslation();

  return (
    <View style={{ flex: 1 }}>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: Platform.OS !== 'web',
          headerStyle: { backgroundColor: colors.navBg },
          headerTintColor: colors.textPrimary,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bgCanvas },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        <Stack.Screen name="auth" options={{ title: t('auth.title') }} />
        <Stack.Screen name="citizen" options={{ title: t('citizen.title') }} />
        <Stack.Screen name="authority" options={{ title: t('authority.title') }} />
        <Stack.Screen name="worker" options={{ title: t('worker.title') }} />
        <Stack.Screen name="track" options={{ title: t('track.title') }} />
        <Stack.Screen name="notifications" options={{ title: t('notifications.title') }} />
        <Stack.Screen name="about" options={{ title: t('about.title') }} />
        <Stack.Screen name="founders" options={{ title: t('founders.title') }} />
        <Stack.Screen name="contact" options={{ title: t('contact.title') }} />
        <Stack.Screen name="support" options={{ title: t('support.title') }} />
        <Stack.Screen name="faq" options={{ title: t('faq.title') }} />
        <Stack.Screen name="help" options={{ title: t('help.title') }} />
        <Stack.Screen name="feedback" options={{ title: t('feedback.title') }} />
        <Stack.Screen name="accessibility" options={{ title: t('accessibility.title') }} />
        <Stack.Screen name="privacy-settings" options={{ title: t('privacySettings.title') }} />
        <Stack.Screen name="terms" options={{ title: t('terms.title') }} />
        <Stack.Screen name="privacy" options={{ title: t('privacy.title') }} />
      </Stack>
      <SupportChatWidget />
    </View>
  );
}

export default function RootLayout() {
  const [i18nReady, setI18nReady] = useState(false);

  useEffect(() => {
    hydrateSavedLanguage().finally(() => setI18nReady(true));
  }, []);

  if (!i18nReady && Platform.OS !== 'web') {
    return null;
  }

  return (
    <SafeAreaProvider>
      <I18nextProvider i18n={i18n}>
        <ThemeProvider>
          <AuthProvider>
            <RootNavigator />
          </AuthProvider>
        </ThemeProvider>
      </I18nextProvider>
    </SafeAreaProvider>
  );
}
