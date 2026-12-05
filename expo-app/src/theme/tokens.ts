import { Platform } from 'react-native';

export type ThemeMode = 'light' | 'dark';

export interface ColorPalette {
  mode: ThemeMode;
  bgCanvas: string;
  bgSurface: string;
  bgSurfaceMuted: string;
  bgSurfaceTint: string;
  borderHairline: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  brandPrimary: string;
  brandPrimaryPressed: string;
  brandPrimaryText: string;
  brandSecondary: string;
  accentAction: string;
  accentActionBg: string;
  accentActionBorder: string;
  accentVerified: string;
  accentVerifiedBg: string;
  accentVerifiedBorder: string;
  statusWarning: string;
  statusWarningBg: string;
  statusWarningBorder: string;
  statusDanger: string;
  statusDangerBg: string;
  statusDangerBorder: string;
  statusInfo: string;
  statusInfoBg: string;
  statusInfoBorder: string;
  navBg: string;
  footerBg: string;
  footerText: string;
  footerMuted: string;
}

export const lightPalette: ColorPalette = {
  mode: 'light',
  bgCanvas: '#F7F4EE',       // Warm Limestone Off-White
  bgSurface: '#FFFDF9',      // Warm Ivory
  bgSurfaceMuted: '#EFECE4', // Sandstone secondary ground
  bgSurfaceTint: '#EAF3EE',  // Soft Civic Sage
  borderHairline: '#DFDAD0', // Architectural stone divider
  borderStrong: '#C5BEB0',   // Grounded input border
  textPrimary: '#15221C',    // Deep Botanical Ink
  textSecondary: '#44514B',  // Slate Olive
  textMuted: '#626E68',      // Muted Stone
  brandPrimary: '#165B43',   // Deep Civic Forest Green
  brandPrimaryPressed: '#0E4230',
  brandPrimaryText: '#FFFDF9',
  brandSecondary: '#1B365D', // Institutional Civic Navy
  accentAction: '#C24D17',   // Muted Terracotta / Civic Engagement
  accentActionBg: '#FEF1EA',
  accentActionBorder: '#F3C7B1',
  accentVerified: '#165B43',
  accentVerifiedBg: '#EAF3EE',
  accentVerifiedBorder: '#B8D9C8',
  statusWarning: '#A8530A',
  statusWarningBg: '#FEF5EB',
  statusWarningBorder: '#F5D6B3',
  statusDanger: '#B42318',
  statusDangerBg: '#FEF2F2',
  statusDangerBorder: '#F9C6C2',
  statusInfo: '#1B365D',
  statusInfoBg: '#EDF1F7',
  statusInfoBorder: '#C3CFE2',
  navBg: '#FFFDF9',
  footerBg: '#162438',       // Deep Civic Navy Footer
  footerText: '#F4F2EC',
  footerMuted: '#B3C0CF',
};

export const darkPalette: ColorPalette = {
  mode: 'dark',
  bgCanvas: '#0D1512',       // Deep Forest Night
  bgSurface: '#131E1A',      // Night Surface
  bgSurfaceMuted: '#1B2923', // Pine Muted Surface
  bgSurfaceTint: '#153126',  // Deep Sage Well
  borderHairline: '#25362E',
  borderStrong: '#364D42',
  textPrimary: '#F4F2EC',
  textSecondary: '#CBD2CD',
  textMuted: '#92A098',
  brandPrimary: '#2A8C66',   // Crisp Civic Emerald
  brandPrimaryPressed: '#227354',
  brandPrimaryText: '#FFFFFF',
  brandSecondary: '#6F99CE', // Night Civic Navy Accent
  accentAction: '#E06D37',   // Warm Terracotta
  accentActionBg: '#361D12',
  accentActionBorder: '#69341B',
  accentVerified: '#34A87B',
  accentVerifiedBg: '#112E22',
  accentVerifiedBorder: '#1E523C',
  statusWarning: '#F5A64B',
  statusWarningBg: '#33200B',
  statusWarningBorder: '#664015',
  statusDanger: '#F27970',
  statusDangerBg: '#381210',
  statusDangerBorder: '#6E221D',
  statusInfo: '#82AEE6',
  statusInfoBg: '#142238',
  statusInfoBorder: '#27426B',
  navBg: '#111B17',
  footerBg: '#09111C',
  footerText: '#F4F2EC',
  footerMuted: '#9FB0C4',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  section: 48,
} as const;

export const radius = {
  sm: 4,
  md: 8,
  lg: 10,
  xl: 14,
  pill: 9999,
} as const;

export const fontFamilies = {
  display: Platform.select({
    web: '"Fraunces", "Plus Jakarta Sans", "Noto Sans Devanagari", "Noto Sans Gujarati", Georgia, serif',
    ios: 'Georgia',
    android: 'serif',
    default: 'serif',
  }),
  sans: Platform.select({
    web: '"Plus Jakarta Sans", "Inter", "Noto Sans Devanagari", "Noto Sans Gujarati", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    ios: 'System',
    android: 'Roboto',
    default: 'System',
  }),
  mono: Platform.select({
    web: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    ios: 'Menlo',
    android: 'monospace',
    default: 'monospace',
  }),
};

export function getTypography(isIndicScript = false) {
  const lhScale = isIndicScript ? 1.15 : 1;
  return {
    display: {
      fontFamily: isIndicScript ? fontFamilies.sans : fontFamilies.display,
      fontSize: Platform.OS === 'web' ? 46 : 32,
      lineHeight: Math.round((Platform.OS === 'web' ? 54 : 40) * lhScale),
      fontWeight: '600' as const,
      letterSpacing: isIndicScript ? 0 : -0.9,
    },
    h1: {
      fontFamily: isIndicScript ? fontFamilies.sans : fontFamilies.display,
      fontSize: Platform.OS === 'web' ? 30 : 25,
      lineHeight: Math.round((Platform.OS === 'web' ? 38 : 33) * lhScale),
      fontWeight: '600' as const,
      letterSpacing: isIndicScript ? 0 : -0.5,
    },
    h2: {
      fontSize: 21,
      lineHeight: Math.round(28 * lhScale),
      fontWeight: '700' as const,
      letterSpacing: isIndicScript ? 0 : -0.2,
    },
    h3: {
      fontSize: 17,
      lineHeight: Math.round(24 * lhScale),
      fontWeight: '600' as const,
    },
    body: {
      fontSize: 15.5,
      lineHeight: Math.round(24 * lhScale),
      fontWeight: '400' as const,
    },
    bodyCompact: {
      fontSize: 14,
      lineHeight: Math.round(21 * lhScale),
      fontWeight: '400' as const,
    },
    label: {
      fontSize: 13.5,
      lineHeight: Math.round(19 * lhScale),
      fontWeight: '600' as const,
    },
    caption: {
      fontSize: 12,
      lineHeight: Math.round(17 * lhScale),
      fontWeight: '500' as const,
    },
  };
}
