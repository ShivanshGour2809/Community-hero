import React from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowRight, Mail } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ORGANIZATION_CONFIG } from '../config/organization';
import { useResponsiveWidth } from '../hooks/useResponsiveWidth';
import { fontFamilies, radius, spacing } from '../theme/tokens';

/**
 * Full-bleed dark architectural grid showcase presenting Shivansh Gour,
 * Community Hero's origin mission, verified contact info, and core stack.
 */
export function FounderShowcaseBand() {
  const { t } = useTranslation();
  const router = useRouter();
  const width = useResponsiveWidth(1200);
  const isWide = width >= 900;

  const gridStyle =
    Platform.OS === 'web'
      ? ({
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.038) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.038) 1px, transparent 1px)',
          backgroundSize: '42px 42px',
        } as unknown as object)
      : undefined;

  return (
    <View style={[styles.outer, gridStyle]}>
      <View style={[styles.inner, isWide ? styles.rowSplit : styles.colStack]}>
        {/* Left: Origin & Mission */}
        <View style={[styles.leftCol, isWide ? { flex: 1.15 } : undefined]}>
          <Text style={styles.tag}>{t('founderBand.tag')}</Text>

          <Text accessibilityRole="header" style={styles.heading}>
            {t('founderBand.heading')}
          </Text>

          <Text style={styles.body}>{t('founderBand.body')}</Text>

          <View style={styles.ctaRow}>
            <Pressable
              onPress={() => router.push('/(tabs)/report')}
              style={({ pressed }) => [
                styles.primaryBtn,
                { backgroundColor: pressed ? '#0E4230' : '#165B43' },
              ]}
            >
              <Text style={styles.primaryBtnText}>{t('founderBand.ctaPrimary')}</Text>
              <ArrowRight size={15} color="#FFFDF9" />
            </Pressable>

            <Pressable
              onPress={() => router.push('/contact')}
              style={styles.secondaryBtn}
            >
              <Mail size={15} color="#D5E0EC" />
              <Text style={styles.secondaryBtnText}>{t('founderBand.ctaSecondary')}</Text>
            </Pressable>
          </View>
        </View>

        {/* Right: Sleek Founder Profile Card */}
        <View style={[styles.founderCard, isWide ? { flex: 0.9 } : undefined]}>
          <View style={[styles.cardHeader, { borderBottomColor: '#1E2F44' }]}>
            <View style={styles.avatarTile}>
              <Text style={styles.avatarInitials}>SG</Text>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.founderName}>{ORGANIZATION_CONFIG.founderName}</Text>
              <Text style={styles.founderRole}>{t('founderBand.role')}</Text>
              <Text style={styles.founderLoc}>{t('founderBand.location')}</Text>
            </View>
          </View>

          <View style={styles.specsStack}>
            <View style={styles.specLine}>
              <Text style={styles.specLabel}>{t('founderBand.emailLabel')}: </Text>
              <Pressable
                onPress={() => Linking.openURL(`mailto:${ORGANIZATION_CONFIG.supportEmail}`).catch(() => {})}
              >
                <Text style={styles.specHighlight}>{ORGANIZATION_CONFIG.supportEmail}</Text>
              </Pressable>
            </View>

            <View style={styles.specLine}>
              <Text style={styles.specLabel}>{t('founderBand.phoneLabel')}: </Text>
              <Pressable
                onPress={() => Linking.openURL(`tel:${ORGANIZATION_CONFIG.contactNumber}`).catch(() => {})}
              >
                <Text style={styles.specHighlight}>+91 {ORGANIZATION_CONFIG.contactNumber}</Text>
              </Pressable>
            </View>

            <View style={styles.specLine}>
              <Text style={styles.specLabel}>{t('founderBand.githubLabel')}: </Text>
              <Pressable
                onPress={() =>
                  Linking.openURL('https://github.com/ShivanshGour2809/Community-hero').catch(() => {})
                }
              >
                <Text style={styles.specValue}>github.com/ShivanshGour2809/Community-hero</Text>
              </Pressable>
            </View>

            <View style={styles.specLine}>
              <Text style={styles.specLabel}>{t('founderBand.stackLabel')}: </Text>
              <Text style={styles.specStackVal}>{t('founderBand.stackVal')}</Text>
            </View>
          </View>

          <View style={styles.cardLinks}>
            <Pressable onPress={() => router.push('/founders')} style={styles.inlineLink}>
              <Text style={styles.inlineLinkText}>{t('founderBand.readStory')}</Text>
              <ArrowRight size={13} color="#5B9BFF" />
            </Pressable>

            <Pressable onPress={() => router.push('/contact')} style={styles.inlineLink}>
              <Text style={[styles.inlineLinkText, { color: '#34A87B' }]}>
                {t('founderBand.sendMessage')}
              </Text>
              <ArrowRight size={13} color="#34A87B" />
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    backgroundColor: '#09111B',
    borderTopWidth: 1,
    borderTopColor: '#19283B',
    paddingVertical: 56,
    paddingHorizontal: spacing.lg,
    marginTop: spacing.xxl,
  },
  inner: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    gap: 36,
    alignItems: 'center',
  },
  rowSplit: {
    flexDirection: 'row',
  },
  colStack: {
    flexDirection: 'column',
  },
  leftCol: {
    gap: 16,
  },
  tag: {
    fontFamily: fontFamilies.mono,
    fontSize: 11.5,
    fontWeight: '600',
    letterSpacing: 1.1,
    color: '#34A87B',
  },
  heading: {
    fontFamily: fontFamilies.display,
    fontSize: Platform.OS === 'web' ? 36 : 26,
    lineHeight: Platform.OS === 'web' ? 44 : 33,
    fontWeight: '600',
    letterSpacing: -0.6,
    color: '#F4F2EC',
  },
  body: {
    fontFamily: fontFamilies.sans,
    fontSize: 15,
    lineHeight: 24,
    color: '#A7B6C8',
    maxWidth: 590,
  },
  ctaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 6,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 46,
    paddingHorizontal: 20,
    borderRadius: radius.pill,
  },
  primaryBtnText: {
    fontFamily: fontFamilies.sans,
    fontSize: 13.5,
    fontWeight: '600',
    color: '#FFFDF9',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 46,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: '#2A3E57',
    backgroundColor: '#101B29',
  },
  secondaryBtnText: {
    fontFamily: fontFamilies.sans,
    fontSize: 13.5,
    fontWeight: '600',
    color: '#E4ECF5',
  },
  founderCard: {
    width: '100%',
    backgroundColor: '#0F1926',
    borderColor: '#21334A',
    borderWidth: 1,
    borderRadius: 16,
    padding: 22,
    gap: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  avatarTile: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: '#165B43',
    borderWidth: 1,
    borderColor: '#2D8A66',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontFamily: fontFamilies.sans,
    fontSize: 19,
    fontWeight: '700',
    color: '#FFFDF9',
  },
  founderName: {
    fontFamily: fontFamilies.sans,
    fontSize: 17,
    fontWeight: '700',
    color: '#F4F2EC',
  },
  founderRole: {
    fontFamily: fontFamilies.sans,
    fontSize: 13,
    color: '#A7B6C8',
  },
  founderLoc: {
    fontFamily: fontFamilies.sans,
    fontSize: 12.5,
    color: '#34A87B',
    marginTop: 1,
  },
  specsStack: {
    gap: 9,
  },
  specLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
  },
  specLabel: {
    fontFamily: fontFamilies.sans,
    fontSize: 13,
    fontWeight: '600',
    color: '#CBD7E6',
  },
  specHighlight: {
    fontFamily: fontFamilies.sans,
    fontSize: 13,
    color: '#34A87B',
  },
  specValue: {
    fontFamily: fontFamilies.sans,
    fontSize: 13,
    color: '#D5E0EC',
  },
  specStackVal: {
    fontFamily: fontFamilies.sans,
    fontSize: 13,
    lineHeight: 19,
    color: '#9FB0C4',
    flexShrink: 1,
  },
  cardLinks: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 18,
    paddingTop: 4,
  },
  inlineLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  inlineLinkText: {
    fontFamily: fontFamilies.sans,
    fontSize: 13,
    fontWeight: '600',
    color: '#5B9BFF',
  },
});
