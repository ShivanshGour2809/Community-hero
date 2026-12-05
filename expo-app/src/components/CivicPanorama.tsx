import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { useResponsiveWidth } from '../hooks/useResponsiveWidth';
import { useTheme } from '../theme/ThemeContext';
import { radius } from '../theme/tokens';

/**
 * Architectural neighborhood street illustration showing a municipal ward building,
 * street lighting, green avenue trees, road issue pin, and verified repair marker.
 * Uses meet-scaling inside a sky-matched container so roofs and lamps never crop on wide desktop screens.
 */
export function CivicPanorama({ height }: { height?: number }) {
  const { mode, colors } = useTheme();
  const width = useResponsiveWidth(1200);
  const resolvedHeight = height ?? (width >= 820 ? 185 : 140);

  const sky = mode === 'dark' ? '#111D18' : '#EFECE4';
  const hill = mode === 'dark' ? '#172821' : '#E2DDD1';
  const buildingNavy = mode === 'dark' ? '#243C5E' : '#1B365D';
  const buildingSlate = mode === 'dark' ? '#1C2E26' : '#CBD3CC';
  const road = mode === 'dark' ? '#1D2522' : '#323E38';
  const sidewalk = mode === 'dark' ? '#2B3832' : '#D9D2C4';
  const treeGreen = colors.brandPrimary;
  const actionOrange = colors.accentAction;

  return (
    <View
      style={[
        styles.wrap,
        { height: resolvedHeight, borderColor: colors.borderHairline, backgroundColor: sky },
      ]}
    >
      {/* Full-width grounded sidewalk/road bands behind SVG meet viewBox for edge-to-edge continuity */}
      <View style={[styles.edgeSidewalk, { backgroundColor: sidewalk }]} />
      <View style={[styles.edgeRoad, { backgroundColor: road }]} />

      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 1080 180"
        preserveAspectRatio="xMidYMax meet"
        style={styles.svgLayer}
      >
        {/* Background terrain */}
        <Path d="M0 112 Q270 84 540 108 T1080 98 L1080 180 L0 180 Z" fill={hill} />

        {/* Left neighborhood avenue tree */}
        <Rect x="44" y="96" width="5" height="24" fill={buildingNavy} />
        <Circle cx="46.5" cy="82" r="20" fill={treeGreen} />

        {/* Municipal Ward Building */}
        <Rect x="84" y="48" width="124" height="72" rx="4" fill={buildingNavy} />
        <Rect x="100" y="62" width="16" height="16" rx="2" fill={sky} opacity={0.88} />
        <Rect x="126" y="62" width="16" height="16" rx="2" fill={sky} opacity={0.88} />
        <Rect x="152" y="62" width="16" height="16" rx="2" fill={sky} opacity={0.88} />
        <Rect x="178" y="62" width="16" height="16" rx="2" fill={sky} opacity={0.88} />
        <Rect x="136" y="92" width="22" height="28" rx="2" fill={sidewalk} />
        <Line x1="147" y1="26" x2="147" y2="48" stroke={buildingNavy} strokeWidth="2.5" />
        <Rect x="147" y="26" width="16" height="10" rx="1" fill={actionOrange} />

        {/* Residential homes & shops */}
        <Rect x="242" y="68" width="76" height="52" rx="3" fill={buildingSlate} />
        <Rect x="256" y="80" width="14" height="13" rx="2" fill={sky} />
        <Rect x="282" y="80" width="14" height="13" rx="2" fill={sky} />

        <Rect x="336" y="76" width="60" height="44" rx="3" fill={buildingNavy} opacity={0.82} />
        <Rect x="348" y="88" width="12" height="12" rx="1.5" fill={sky} opacity={0.85} />
        <Rect x="368" y="88" width="12" height="12" rx="1.5" fill={sky} opacity={0.85} />

        {/* Center-Right Ward Community Park & Buildings */}
        <Rect x="676" y="62" width="84" height="58" rx="3" fill={buildingSlate} />
        <Rect x="692" y="76" width="14" height="14" rx="2" fill={sky} />
        <Rect x="718" y="76" width="14" height="14" rx="2" fill={sky} />

        <Rect x="782" y="72" width="74" height="48" rx="3" fill={buildingNavy} opacity={0.9} />
        <Rect x="798" y="84" width="12" height="12" rx="1.5" fill={sky} opacity={0.85} />
        <Rect x="820" y="84" width="12" height="12" rx="1.5" fill={sky} opacity={0.85} />

        <Rect x="884" y="64" width="90" height="56" rx="3" fill={buildingSlate} />
        <Rect x="900" y="78" width="14" height="14" rx="2" fill={sky} />
        <Rect x="926" y="78" width="14" height="14" rx="2" fill={sky} />

        {/* Streetlights */}
        <Line x1="430" y1="38" x2="430" y2="120" stroke={buildingNavy} strokeWidth="3" />
        <Path d="M430 38 Q446 34 452 40" stroke={buildingNavy} strokeWidth="3" fill="none" />
        <Circle cx="452" cy="42" r="4.5" fill={actionOrange} opacity={0.9} />

        <Line x1="636" y1="38" x2="636" y2="120" stroke={buildingNavy} strokeWidth="3" />
        <Path d="M636 38 Q620 34 614 40" stroke={buildingNavy} strokeWidth="3" fill="none" />
        <Circle cx="614" cy="42" r="4.5" fill={treeGreen} />

        {/* Avenue Trees */}
        <Rect x="404" y="96" width="4" height="24" fill={buildingNavy} />
        <Circle cx="406" cy="84" r="17" fill={treeGreen} opacity={0.92} />
        <Rect x="1018" y="92" width="5" height="28" fill={buildingNavy} />
        <Circle cx="1020.5" cy="76" r="22" fill={treeGreen} />

        {/* Sidewalk & Paved Road */}
        <Rect x="0" y="120" width="1080" height="14" fill={sidewalk} />
        <Rect x="0" y="134" width="1080" height="46" fill={road} />
        <Line
          x1="20"
          y1="156"
          x2="1060"
          y2="156"
          stroke={sidewalk}
          strokeWidth="2.5"
          strokeDasharray="20 14"
          opacity={0.7}
        />

        {/* Civic Issue Location Pin on Road (Terracotta) */}
        <Circle cx="504" cy="155" r="11" fill={actionOrange} opacity={0.3} />
        <Path
          d="M504 100C494.6 100 487 107.6 487 117C487 129.2 504 144 504 144C504 144 521 129.2 521 117C521 107.6 513.4 100 504 100Z"
          fill={actionOrange}
          stroke={colors.bgSurface}
          strokeWidth="2.5"
        />
        <Circle cx="504" cy="117" r="5" fill={colors.bgSurface} />

        {/* Verified Repair Pin near Streetlight (Forest Green) */}
        <Path
          d="M612 104C604.8 104 599 109.8 599 117C599 126.4 612 137 612 137C612 137 625 126.4 625 117C625 109.8 619.2 104 612 104Z"
          fill={treeGreen}
          stroke={colors.bgSurface}
          strokeWidth="2.2"
        />
        <Path
          d="M607 117 L610.5 120.5 L617.5 113.5"
          stroke={colors.bgSurface}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    borderRadius: radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  edgeSidewalk: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 46,
    height: 14,
  },
  edgeRoad: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 46,
  },
  svgLayer: {
    position: 'relative',
    zIndex: 2,
  },
});
