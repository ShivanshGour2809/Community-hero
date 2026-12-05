import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LogIn, ShieldCheck, UserPlus, Wrench } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppShell } from '../src/components/AppShell';
import { BrandLogo } from '../src/components/BrandLogo';
import { NoticeBanner, SectionCard } from '../src/components/CivicBadges';
import { useAuth } from '../src/context/AuthContext';
import { useTheme } from '../src/theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../src/theme/tokens';

type AuthMode = 'login' | 'register' | 'staff';

export default function AuthScreen() {
  const { t } = useTranslation();
  const { colors, typography } = useTheme();
  const { loginUser, registerCitizen } = useAuth();
  const router = useRouter();

  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const routeAfterAuth = (role: string) => {
    if (role === 'authority') {
      router.replace('/authority');
    } else if (role === 'worker') {
      router.replace('/worker');
    } else {
      router.replace('/citizen');
    }
  };

  const handleSubmit = async () => {
    setErrorMsg('');
    if (!email.trim() || !password) {
      setErrorMsg(t('auth.errorMissingFields'));
      return;
    }
    if (!email.includes('@')) {
      setErrorMsg(t('auth.errorInvalidEmail'));
      return;
    }
    if (authMode === 'register' && (!name.trim() || !mobile.trim())) {
      setErrorMsg(t('auth.errorMissingFields'));
      return;
    }
    if (password.length < 6) {
      setErrorMsg(t('auth.errorWeakPassword'));
      return;
    }

    setBusy(true);
    try {
      const signedInUser =
        authMode === 'register'
          ? await registerCitizen({ name, email, mobile, password })
          : await loginUser({ email, password });
      routeAfterAuth(signedInUser.role);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('auth.errorMissingFields'));
    } finally {
      setBusy(false);
    }
  };

  const fillDemo = (role: 'authority' | 'worker') => {
    setErrorMsg('');
    setAuthMode('staff');
    if (role === 'authority') {
      setEmail('authority@communityhero.gov.in');
      setPassword('Authority@123');
    } else {
      setEmail('worker1@communityhero.gov.in');
      setPassword('Worker@123');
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

  const tabs: { key: AuthMode; label: string }[] = [
    { key: 'login', label: t('auth.tabLogin') },
    { key: 'register', label: t('auth.tabRegister') },
    { key: 'staff', label: t('auth.tabStaff') },
  ];

  return (
    <AppShell maxWidth={560}>
      <SectionCard style={styles.card}>
        <View style={styles.header}>
          <BrandLogo size={38} />
          <Text style={[typography.h1, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
            {t('auth.title')}
          </Text>
          <Text style={[typography.bodyCompact, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
            {t('auth.subtitle')}
          </Text>
        </View>

        <View style={[styles.tabRow, { backgroundColor: colors.bgSurfaceMuted, borderColor: colors.borderHairline }]}>
          {tabs.map((tab) => {
            const active = authMode === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => {
                  setAuthMode(tab.key);
                  setErrorMsg('');
                }}
                style={[
                  styles.tabBtn,
                  active ? { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline } : undefined,
                ]}
              >
                <Text
                  style={[
                    typography.caption,
                    {
                      color: active ? colors.brandPrimary : colors.textSecondary,
                      fontWeight: '700',
                      fontFamily: fontFamilies.sans,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {authMode === 'staff' ? (
          <View style={styles.staffBox}>
            <Text style={[typography.caption, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
              {t('auth.staffHint')}
            </Text>
            <View style={styles.demoRow}>
              <Pressable
                onPress={() => fillDemo('authority')}
                style={[
                  styles.demoBtn,
                  { backgroundColor: colors.bgSurfaceMuted, borderColor: colors.borderHairline },
                ]}
              >
                <ShieldCheck size={15} color={colors.brandPrimary} />
                <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '600', fontFamily: fontFamilies.sans }]}>
                  {t('auth.fillAuthorityDemo')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => fillDemo('worker')}
                style={[
                  styles.demoBtn,
                  { backgroundColor: colors.bgSurfaceMuted, borderColor: colors.borderHairline },
                ]}
              >
                <Wrench size={15} color={colors.accentVerified} />
                <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '600', fontFamily: fontFamilies.sans }]}>
                  {t('auth.fillWorkerDemo')}
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {errorMsg ? <NoticeBanner tone="danger" message={errorMsg} /> : null}

        {authMode === 'register' ? (
          <>
            <View style={styles.field}>
              <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                {t('auth.nameLabel')}
              </Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder={t('auth.namePlaceholder')}
                placeholderTextColor={colors.textMuted}
                style={inputStyle}
              />
            </View>
            <View style={styles.field}>
              <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                {t('auth.mobileLabel')}
              </Text>
              <TextInput
                value={mobile}
                onChangeText={setMobile}
                keyboardType="phone-pad"
                placeholder={t('auth.mobilePlaceholder')}
                placeholderTextColor={colors.textMuted}
                style={inputStyle}
              />
            </View>
          </>
        ) : null}

        <View style={styles.field}>
          <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
            {t('auth.emailLabel')}
          </Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder={t('auth.emailPlaceholder')}
            placeholderTextColor={colors.textMuted}
            style={inputStyle}
          />
        </View>

        <View style={styles.field}>
          <Text style={[typography.label, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
            {t('auth.passwordLabel')}
          </Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder={t('auth.passwordPlaceholder')}
            placeholderTextColor={colors.textMuted}
            style={inputStyle}
          />
        </View>

        <Pressable
          onPress={handleSubmit}
          disabled={busy}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.submitBtn,
            {
              backgroundColor: busy
                ? colors.borderStrong
                : pressed
                  ? colors.brandPrimaryPressed
                  : colors.brandPrimary,
            },
          ]}
        >
          {authMode === 'register' ? (
            <UserPlus size={17} color={colors.brandPrimaryText} />
          ) : (
            <LogIn size={17} color={colors.brandPrimaryText} />
          )}
          <Text style={[typography.label, { color: colors.brandPrimaryText, fontFamily: fontFamilies.sans }]}>
            {busy
              ? authMode === 'register'
                ? t('auth.creatingAccount')
                : t('auth.signingIn')
              : authMode === 'register'
                ? t('auth.registerBtn')
                : t('auth.loginBtn')}
          </Text>
        </Pressable>

        <NoticeBanner tone="info" message={t('auth.authNotice')} />
      </SectionCard>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.lg,
    padding: spacing.xl,
  },
  header: {
    gap: spacing.sm,
  },
  tabRow: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  staffBox: {
    gap: 8,
  },
  demoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  demoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  field: {
    gap: 6,
  },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: 15,
    fontFamily: fontFamilies.sans,
  },
  submitBtn: {
    minHeight: 48,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});
