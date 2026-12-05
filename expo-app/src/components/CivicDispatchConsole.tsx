import React, { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowRight, CheckCircle2, Clock, Cpu, ShieldCheck } from 'lucide-react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { fontFamilies, radius, spacing } from '../theme/tokens';
import { CivicComplaint, PublicStats } from '../types/civic';

type ScenarioKey = 'Roads' | 'Streetlights' | 'Water';
type ModeKey = 'triage' | 'sla' | 'proof';

interface CivicDispatchConsoleProps {
  complaints: CivicComplaint[];
  stats: PublicStats | null;
}

/**
 * Interactive dark "Running Civic Console" in the hero right column:
 * lets visitors switch real civic scenarios, inspect the live SVG pipeline,
 * toggle AI / SLA / Proof audit telemetry, and launch the full Civic Map.
 */
export function CivicDispatchConsole({ complaints, stats }: CivicDispatchConsoleProps) {
  const { t } = useTranslation();
  const router = useRouter();

  const [scenario, setScenario] = useState<ScenarioKey>('Roads');
  const [mode, setMode] = useState<ModeKey>('triage');
  const [rtiSimulated, setRtiSimulated] = useState(false);

  const scenarios: { key: ScenarioKey; label: string; routeCode: string }[] = [
    { key: 'Roads', label: t('categories.Roads'), routeCode: 'IND · WARD' },
    { key: 'Streetlights', label: t('categories.Streetlights'), routeCode: 'LED · SLA' },
    { key: 'Water', label: t('categories.Water'), routeCode: 'H2O · URGENT' },
  ];

  const activeScenario = scenarios.find((s) => s.key === scenario) || scenarios[0];

  const matchingTicket = useMemo(() => {
    const byCat = complaints.find((c) => c.category === scenario);
    return byCat || complaints[0] || null;
  }, [complaints, scenario]);

  const summaryLine = matchingTicket
    ? `${matchingTicket.complaintId} · ${matchingTicket.address || `${matchingTicket.latitude.toFixed(3)}, ${matchingTicket.longitude.toFixed(3)}`}`
    : `${t(`categories.${scenario}`)} · Indore Civic Ward`;

  const telemetrySub = stats
    ? `${t('home.statTotal')}: ${stats.totalComplaints} · ${t('home.statResolved')}: ${stats.resolvedIssues} · ${t('home.statActive')}: ${stats.activeComplaints}`
    : 'Gemini Flash Triage · 150m Deduplication · 48h SLA Tracking';

  const modeButtons: { key: ModeKey; label: string }[] = [
    { key: 'triage', label: t('console.tabTriage') },
    { key: 'sla', label: t('console.tabSla') },
    { key: 'proof', label: t('console.tabProof') },
  ];

  const rows = useMemo(() => {
    if (rtiSimulated) {
      return [
        {
          id: 'rti-1',
          title: t('showcase.rtiPreviewHeader'),
          sub: t('showcase.rtiPreviewBreached', {
            id: matchingTicket?.complaintId || 'CH-2026-0001',
            category: t(`categories.${scenario}`),
            location: matchingTicket?.address || 'Ward Jurisdiction',
          }),
          badge: 'RTI',
          barPct: '100%',
          barColor: '#E06D37',
        },
        {
          id: 'rti-2',
          title: t('console.stepRow2Title'),
          sub: t('console.stepRow2Sub'),
          badge: '150m',
          barPct: '88%',
          barColor: '#34A87B',
        },
      ];
    }

    if (mode === 'sla') {
      return [
        {
          id: 'sla-1',
          title: matchingTicket
            ? `${matchingTicket.complaintId} · ${matchingTicket.status}`
            : t('console.stepRow2Title'),
          sub: matchingTicket?.description || t('console.stepRow2Sub'),
          badge: matchingTicket?.severity || 'High',
          barPct: matchingTicket?.status === 'Resolved' ? '100%' : '76%',
          barColor: matchingTicket?.status === 'Resolved' ? '#34A87B' : '#E06D37',
        },
        {
          id: 'sla-2',
          title: t('console.stepRow3Title'),
          sub: t('console.stepRow3Sub'),
          badge: '48h',
          barPct: '92%',
          barColor: '#34A87B',
        },
        {
          id: 'sla-3',
          title: t('console.stepRow1Title'),
          sub: t('console.stepRow1Sub'),
          badge: 'AI',
          barPct: '84%',
          barColor: '#34A87B',
        },
      ];
    }

    if (mode === 'proof') {
      return [
        {
          id: 'proof-1',
          title: t('console.stepRow3Title'),
          sub: t('showcase.auditAfterDesc'),
          badge: 'AUDIT',
          barPct: '96%',
          barColor: '#34A87B',
        },
        {
          id: 'proof-2',
          title: t('showcase.auditBeforeTitle'),
          sub: t('showcase.auditBeforeDesc'),
          badge: 'GPS',
          barPct: '90%',
          barColor: '#34A87B',
        },
        {
          id: 'proof-3',
          title: t('console.stepRow2Title'),
          sub: t('console.stepRow2Sub'),
          badge: 'CLUSTER',
          barPct: '82%',
          barColor: '#6F99CE',
        },
      ];
    }

    return [
      {
        id: 'tri-1',
        title: t('console.stepRow1Title'),
        sub: t('console.stepRow1Sub'),
        badge: '94',
        barPct: '94%',
        barColor: '#34A87B',
      },
      {
        id: 'tri-2',
        title: t('console.stepRow2Title'),
        sub: t('console.stepRow2Sub'),
        badge: '88',
        barPct: '88%',
        barColor: '#34A87B',
      },
      {
        id: 'tri-3',
        title: t('console.stepRow3Title'),
        sub: t('console.stepRow3Sub'),
        badge: '100',
        barPct: '100%',
        barColor: '#34A87B',
      },
    ];
  }, [rtiSimulated, mode, matchingTicket, scenario, t]);

  return (
    <View style={styles.consoleShell}>
      {/* Top Status Bar */}
      <View style={[styles.topBar, { borderBottomColor: '#1E2D3D' }]}>
        <View style={styles.brandRow}>
          <View
            style={[
              styles.pulseDot,
              Platform.OS === 'web' ? ({ className: 'ch-live-dot' } as unknown as object) : undefined,
            ]}
          />
          <Text style={styles.consoleTitle}>{t('console.headerBadge')}</Text>
        </View>
        <View style={styles.routeChip}>
          <Text style={styles.routeChipText}>{activeScenario.routeCode}</Text>
        </View>
      </View>

      {/* Scenario Switcher Tabs */}
      <View style={styles.scenarioTabs}>
        {scenarios.map((s) => {
          const active = s.key === scenario;
          return (
            <Pressable
              key={s.key}
              onPress={() => {
                setScenario(s.key);
                setRtiSimulated(false);
              }}
              style={[
                styles.scenarioTab,
                active ? styles.scenarioTabActive : styles.scenarioTabIdle,
              ]}
            >
              <Text
                style={[
                  styles.scenarioTabText,
                  { color: active ? '#F4F2EC' : '#8FA2B7' },
                ]}
                numberOfLines={1}
              >
                {s.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Dark SVG Civic Pipeline Box */}
      <View style={styles.pipelineCard}>
        <View style={styles.pipelineHead}>
          <Text style={styles.pipelineLabel}>{t('console.topologyLabel')}</Text>
          <View style={styles.statusOkRow}>
            <ShieldCheck size={12} color="#34A87B" />
            <Text style={styles.pipelineStatusText}>
              {matchingTicket ? matchingTicket.status : 'Active'}
            </Text>
          </View>
        </View>

        <View style={styles.svgWrap}>
          <Svg width="100%" height={72} viewBox="0 0 360 72" fill="none">
            {/* Baseline muted route */}
            <Line
              x1={42}
              y1={28}
              x2={318}
              y2={28}
              stroke="#24384E"
              strokeWidth={1.6}
              strokeDasharray="4 4"
            />
            {/* Curved emerald active verification arc */}
            <Path
              d="M42 28 Q 180 62 318 28"
              stroke="#34A87B"
              strokeWidth={2}
              strokeDasharray="5 4"
            />
            {/* Node 1: Citizen GPS */}
            <Circle cx={42} cy={28} r={7} fill="#0B131E" stroke="#E06D37" strokeWidth={2.4} />
            <Circle cx={42} cy={28} r={2.5} fill="#E06D37" />
            {/* Node 2: AI + Cluster */}
            <Circle cx={180} cy={45} r={7} fill="#0B131E" stroke="#34A87B" strokeWidth={2.4} />
            <Circle cx={180} cy={45} r={2.5} fill="#34A87B" />
            {/* Node 3: Verified Repair */}
            <Circle cx={318} cy={28} r={7} fill="#0B131E" stroke="#6F99CE" strokeWidth={2.4} />
            <Circle cx={318} cy={28} r={2.5} fill="#6F99CE" />
          </Svg>
          <View style={styles.nodeLabelsRow}>
            <Text style={styles.nodeLabel}>{t('console.nodeCitizen')}</Text>
            <Text style={[styles.nodeLabel, { color: '#34A87B' }]}>{t('console.nodeAi')}</Text>
            <Text style={styles.nodeLabel}>{t('console.nodeRepair')}</Text>
          </View>
        </View>

        <Text style={styles.summaryText} numberOfLines={1}>
          {summaryLine}
        </Text>
        <Text style={styles.telemetrySubText} numberOfLines={1}>
          {telemetrySub}
        </Text>
      </View>

      {/* Mode Switcher + Simulate RTI Toggle */}
      <View style={styles.controlsRow}>
        <View style={styles.modeRow}>
          {modeButtons.map((m) => {
            const active = mode === m.key && !rtiSimulated;
            return (
              <Pressable
                key={m.key}
                onPress={() => {
                  setMode(m.key);
                  setRtiSimulated(false);
                }}
                style={[styles.modePill, active ? styles.modePillActive : styles.modePillIdle]}
              >
                <Text style={[styles.modePillText, { color: active ? '#FFFDF9' : '#9EB0C4' }]}>
                  {m.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          onPress={() => setRtiSimulated((v) => !v)}
          style={[
            styles.simBtn,
            rtiSimulated ? { borderColor: '#E06D37', backgroundColor: '#2B1810' } : undefined,
          ]}
        >
          {rtiSimulated ? (
            <CheckCircle2 size={12} color="#E06D37" />
          ) : (
            <Clock size={12} color="#9EB0C4" />
          )}
          <Text style={[styles.simBtnText, { color: rtiSimulated ? '#F5A64B' : '#CBD7E6' }]}>
            {rtiSimulated ? t('console.simulateBack') : t('console.simulateRti')}
          </Text>
        </Pressable>
      </View>

      {/* Ranked Telemetry / Queue Cards */}
      <View style={styles.rowsStack}>
        {rows.map((r) => (
          <Pressable
            key={r.id}
            onPress={() =>
              matchingTicket
                ? router.push(`/track?id=${encodeURIComponent(matchingTicket.complaintId)}`)
                : router.push('/(tabs)/map')
            }
            style={styles.telemetryRow}
          >
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={styles.rowTitle} numberOfLines={1}>
                {r.title}
              </Text>
              <Text style={styles.rowSub} numberOfLines={2}>
                {r.sub}
              </Text>
            </View>
            <View style={styles.meterWrap}>
              <View style={styles.meterTrack}>
                <View
                  style={[
                    styles.meterFill,
                    { width: r.barPct as unknown as number, backgroundColor: r.barColor },
                  ]}
                />
              </View>
              <View style={styles.scoreBadge}>
                <Text style={styles.scoreBadgeText}>{r.badge}</Text>
              </View>
            </View>
          </Pressable>
        ))}
      </View>

      {/* Bottom Launch Action */}
      <Pressable
        onPress={() => router.push('/(tabs)/map')}
        style={({ pressed }) => [
          styles.launchBtn,
          { backgroundColor: pressed ? '#0E4230' : '#165B43' },
        ]}
      >
        <Cpu size={15} color="#FFFDF9" />
        <Text style={styles.launchBtnText}>{t('console.launchMapCta')}</Text>
        <ArrowRight size={15} color="#FFFDF9" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  consoleShell: {
    backgroundColor: '#0B131E',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1E2D3D',
    padding: spacing.lg,
    gap: 12,
    shadowColor: '#040911',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 8,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    gap: 8,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 99,
    backgroundColor: '#34A87B',
  },
  consoleTitle: {
    fontFamily: fontFamilies.mono,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.7,
    color: '#D5E0EC',
  },
  routeChip: {
    backgroundColor: '#132032',
    borderColor: '#25384F',
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  routeChipText: {
    fontFamily: fontFamilies.mono,
    fontSize: 10,
    color: '#9EB0C4',
  },
  scenarioTabs: {
    flexDirection: 'row',
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#182636',
    paddingBottom: 8,
  },
  scenarioTab: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  scenarioTabActive: {
    backgroundColor: '#18293D',
  },
  scenarioTabIdle: {
    backgroundColor: 'transparent',
  },
  scenarioTabText: {
    fontFamily: fontFamilies.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  pipelineCard: {
    backgroundColor: '#0F1A28',
    borderColor: '#1E2F44',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 6,
  },
  pipelineHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pipelineLabel: {
    fontFamily: fontFamilies.mono,
    fontSize: 10,
    letterSpacing: 0.7,
    color: '#7389A3',
  },
  statusOkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  pipelineStatusText: {
    fontFamily: fontFamilies.mono,
    fontSize: 10.5,
    color: '#34A87B',
  },
  svgWrap: {
    gap: 2,
    marginTop: 2,
  },
  nodeLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  nodeLabel: {
    fontFamily: fontFamilies.mono,
    fontSize: 10,
    color: '#8FA2B7',
  },
  summaryText: {
    fontFamily: fontFamilies.sans,
    fontSize: 12.5,
    fontWeight: '600',
    color: '#F4F2EC',
    marginTop: 4,
  },
  telemetrySubText: {
    fontFamily: fontFamilies.mono,
    fontSize: 10.5,
    color: '#7E93AC',
    fontVariant: ['tabular-nums'],
  },
  controlsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 4,
    flexWrap: 'wrap',
  },
  modePill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
  },
  modePillActive: {
    backgroundColor: '#165B43',
  },
  modePillIdle: {
    backgroundColor: '#132032',
  },
  modePillText: {
    fontFamily: fontFamilies.sans,
    fontSize: 11.5,
    fontWeight: '600',
  },
  simBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: '#24354B',
    backgroundColor: '#111C2B',
  },
  simBtnText: {
    fontFamily: fontFamilies.sans,
    fontSize: 11,
    fontWeight: '600',
  },
  rowsStack: {
    gap: 8,
  },
  telemetryRow: {
    backgroundColor: '#101B2A',
    borderColor: '#1E2F44',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  rowTitle: {
    fontFamily: fontFamilies.sans,
    fontSize: 12.5,
    fontWeight: '600',
    color: '#F4F2EC',
  },
  rowSub: {
    fontFamily: fontFamilies.sans,
    fontSize: 11,
    lineHeight: 16,
    color: '#8FA2B7',
  },
  meterWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  meterTrack: {
    width: 38,
    height: 4,
    borderRadius: 99,
    backgroundColor: '#1E2F44',
    overflow: 'hidden',
  },
  meterFill: {
    height: 4,
    borderRadius: 99,
  },
  scoreBadge: {
    backgroundColor: '#17283D',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
    minWidth: 32,
    alignItems: 'center',
  },
  scoreBadgeText: {
    fontFamily: fontFamilies.mono,
    fontSize: 10.5,
    fontWeight: '600',
    color: '#D5E0EC',
    fontVariant: ['tabular-nums'],
  },
  launchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 44,
    borderRadius: radius.md,
    paddingHorizontal: 14,
  },
  launchBtnText: {
    fontFamily: fontFamilies.sans,
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFDF9',
  },
});
