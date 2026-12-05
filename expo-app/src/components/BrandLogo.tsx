import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';
import { fontFamilies } from '../theme/tokens';

interface BrandLogoProps {
  variant?: 'auto' | 'light' | 'dark';
  size?: number;
  showWordmark?: boolean;
  subtitle?: string;
}

export function BrandLogo({
  variant = 'auto',
  size = 34,
  showWordmark = true,
  subtitle,
}: BrandLogoProps) {
  const { mode, colors } = useTheme();
  const isDarkSurface = variant === 'dark' || (variant === 'auto' && mode === 'dark');

  const tileFill = isDarkSurface ? '#162438' : '#FFFDF9';
  const tileStroke = isDarkSurface ? '#2A3F5B' : '#DFDAD0';
  const pinColor = isDarkSurface ? '#34A87B' : '#165B43';
  const pillarColor = isDarkSurface ? '#F4F2EC' : '#1B365D';
  const arcColor = isDarkSurface ? '#34A87B' : '#165B43';
  const beaconColor = isDarkSurface ? '#E06D37' : '#C24D17';
  const wordmarkColor = variant === 'dark' ? '#F4F2EC' : variant === 'light' ? '#15221C' : colors.textPrimary;
  const subColor = variant === 'dark' ? '#B3C0CF' : variant === 'light' ? '#626E68' : colors.textMuted;

  return (
    <View style={styles.row} accessibilityRole="image" accessibilityLabel="Community Hero">
      <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
        <Rect
          x={1}
          y={1}
          width={62}
          height={62}
          rx={15}
          fill={tileFill}
          stroke={tileStroke}
          strokeWidth={2}
        />
        <Path
          d="M32 10C22.059 10 14 18.059 14 28C14 40.5 32 54 32 54C32 54 50 40.5 50 28C50 18.059 41.941 10 32 10Z"
          stroke={pinColor}
          strokeWidth={3}
          strokeLinejoin="round"
        />
        <Path
          d="M23 33V25M32 35V22M41 33V25"
          stroke={pillarColor}
          strokeWidth={2.6}
          strokeLinecap="round"
        />
        <Path
          d="M21 34C24.2 38.2 27.9 40 32 40C36.1 40 39.8 38.2 43 34"
          stroke={arcColor}
          strokeWidth={2.8}
          strokeLinecap="round"
        />
        <Circle cx={32} cy={18.5} r={2.5} fill={beaconColor} />
      </Svg>

      {showWordmark ? (
        <View style={styles.wordmarkWrap}>
          <Text style={[styles.wordmark, { color: wordmarkColor }]} numberOfLines={1}>
            Community Hero
          </Text>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: subColor }]} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  wordmarkWrap: {
    justifyContent: 'center',
  },
  wordmark: {
    fontFamily: fontFamilies.sans,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: fontFamilies.sans,
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
});
