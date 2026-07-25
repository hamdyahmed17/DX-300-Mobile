import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, Linking, Alert,
} from 'react-native';
import { useTelemetry, Threat } from '../hooks/useTelemetry';
import { COLORS } from '../utils/colors';
import { getServerUrl } from '../api/http';

const SEVERITY_CONFIG = {
  1: { text: 'HOSTILE', color: COLORS.danger, bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.3)' },
  2: { text: 'CAUTION', color: COLORS.warning, bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.3)' },
  4: { text: 'FRIENDLY', color: COLORS.safe, bg: 'rgba(16,185,129,0.1)', border: 'rgba(16,185,129,0.3)' },
};

function ThreatRow({ t, selected, onSelect, onSetState, state }: {
  t: Threat; selected: boolean; onSelect: () => void;
  onSetState: (s: 'whitelist' | 'blacklist') => void;
  state?: 'whitelist' | 'blacklist';
}) {
  const sv = SEVERITY_CONFIG[t.severity] || SEVERITY_CONFIG[2];
  return (
    <TouchableOpacity
      style={[styles.row, selected && styles.rowSelected]}
      onPress={onSelect}
      activeOpacity={0.7}
    >
      <View style={styles.rowTop}>
        <View style={[styles.badge, { backgroundColor: sv.bg, borderColor: sv.border }]}>
          <View style={[styles.dot, { backgroundColor: sv.color }]} />
          <Text style={[styles.badgeText, { color: sv.color }]}>{sv.text}</Text>
        </View>
        <Text style={styles.clsText}>{t.cls}</Text>
        <Text style={styles.idText}>({t.id.length > 16 ? t.id.slice(0, 16) + '…' : t.id})</Text>
      </View>

      <View style={styles.rowMid}>
        <Text style={styles.metaText}>{Math.round(t.distance)}m · {Math.round(t.bearing)}° AZ</Text>
        {t.alt ? <Text style={styles.metaText}> · {t.alt}m alt</Text> : null}
        {t.speed ? <Text style={styles.metaText}> · {t.speed}m/s</Text> : null}
      </View>

      {t.ai && (
        <View style={styles.aiRow}>
          <View style={[styles.aiTag, {
            backgroundColor: t.ai.ai_threat_class === 'HOSTILE' ? 'rgba(239,68,68,0.2)' :
              t.ai.ai_threat_class === 'FRIENDLY' ? 'rgba(16,185,129,0.2)' : 'rgba(168,85,247,0.2)',
            borderColor: t.ai.ai_threat_class === 'HOSTILE' ? COLORS.danger :
              t.ai.ai_threat_class === 'FRIENDLY' ? COLORS.safe : COLORS.purple,
          }]}>
            <Text style={{ color: t.ai.ai_threat_class === 'HOSTILE' ? COLORS.danger : t.ai.ai_threat_class === 'FRIENDLY' ? COLORS.safe : COLORS.purple, fontSize: 9, fontWeight: 'bold', fontFamily: 'monospace' }}>
              AI: {t.ai.ai_threat_class} {t.ai.ai_confidence}%
            </Text>
          </View>
          <Text style={styles.intentText}>INTENT: {t.ai.ai_intent}</Text>
          {t.ai.ttb_sec != null && (
            <View style={[styles.ttbTag, { backgroundColor: t.ai.ttb_sec === 0 ? 'rgba(239,68,68,0.3)' : 'rgba(168,85,247,0.2)' }]}>
              <Text style={{ color: t.ai.ttb_sec === 0 ? COLORS.danger : COLORS.purple, fontSize: 9, fontWeight: 'bold' }}>
                {t.ai.ttb_sec === 0 ? 'BREACH' : `TTB: ${t.ai.ttb_sec}s`}
              </Text>
            </View>
          )}
        </View>
      )}

      {selected && (
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.actionBtn, state === 'whitelist' && { backgroundColor: COLORS.safe, borderColor: COLORS.safe }]}
            onPress={() => onSetState('whitelist')}
          >
            <Text style={[styles.actionText, { color: COLORS.safe }]}>✓ FRIENDLY</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, state === 'blacklist' && { backgroundColor: COLORS.danger, borderColor: COLORS.danger }]}
            onPress={() => onSetState('blacklist')}
          >
            <Text style={[styles.actionText, { color: COLORS.danger }]}>⚠ HOSTILE</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={async () => {
              const base = await getServerUrl();
              Linking.openURL(`${base}/api/export/${encodeURIComponent(t.id)}?format=kml`);
            }}
          >
            <Text style={[styles.actionText, { color: COLORS.textbody }]}>↓ KML</Text>
          </TouchableOpacity>
        </View>
      )}
    </TouchableOpacity>
  );
}

export default function ThreatListPanel() {
  const { threats, selectedId, setSelectedId, targetState, setTargetState } = useTelemetry();
  const [sortBy, setSortBy] = useState<'severity' | 'distance' | 'rssi'>('severity');

  const sorted = [...threats].sort((a, b) => {
    if (sortBy === 'severity') return a.severity - b.severity;
    if (sortBy === 'distance') return a.distance - b.distance;
    if (sortBy === 'rssi') return b.rssi - a.rssi;
    return 0;
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🛡 Active Threat Registry ({threats.length})</Text>
        <View style={styles.sortRow}>
          {(['severity', 'distance', 'rssi'] as const).map((s) => (
            <TouchableOpacity key={s} onPress={() => setSortBy(s)}
              style={[styles.sortBtn, sortBy === s && styles.sortBtnActive]}>
              <Text style={[styles.sortText, sortBy === s && { color: COLORS.accent }]}>
                {s.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {sorted.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No active RF drone targets detected in range.</Text>
        </View>
      ) : (
        <FlatList
          data={sorted}
          keyExtractor={(t) => t.id}
          renderItem={({ item }) => (
            <ThreatRow
              t={item}
              selected={item.id === selectedId}
              onSelect={() => setSelectedId(item.id)}
              onSetState={(s) => setTargetState(item.id, s)}
              state={targetState[item.id]}
            />
          )}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          contentContainerStyle={{ paddingBottom: 8 }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.appbg },
  header: { backgroundColor: COLORS.panelheader, padding: 10, borderBottomWidth: 1, borderBottomColor: COLORS.panelborder },
  headerTitle: { color: COLORS.textlight, fontWeight: 'bold', fontSize: 12, marginBottom: 6 },
  sortRow: { flexDirection: 'row', gap: 6 },
  sortBtn: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 3, borderWidth: 1, borderColor: COLORS.panelborder },
  sortBtnActive: { borderColor: COLORS.accent, backgroundColor: 'rgba(59,130,246,0.1)' },
  sortText: { color: COLORS.textmuted, fontSize: 9, fontWeight: 'bold', fontFamily: 'monospace' },
  row: { padding: 10, backgroundColor: COLORS.panelbg },
  rowSelected: { borderLeftWidth: 3, borderLeftColor: COLORS.accent, backgroundColor: 'rgba(26,54,93,0.6)' },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  badge: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 3, gap: 4 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontSize: 9, fontWeight: '800', fontFamily: 'monospace', letterSpacing: 1 },
  clsText: { color: COLORS.textwhite, fontWeight: '600', fontSize: 11, flex: 1 },
  idText: { color: COLORS.highlight, fontSize: 9, fontFamily: 'monospace' },
  rowMid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 4 },
  metaText: { color: COLORS.textmuted, fontSize: 10, fontFamily: 'monospace' },
  aiRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  aiTag: { borderWidth: 1, paddingHorizontal: 5, paddingVertical: 2, borderRadius: 3 },
  intentText: { color: COLORS.warning, fontSize: 9, fontFamily: 'monospace', fontWeight: 'bold' },
  ttbTag: { paddingHorizontal: 5, paddingVertical: 2, borderRadius: 3 },
  actionRow: { flexDirection: 'row', gap: 6, marginTop: 8 },
  actionBtn: { paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: COLORS.panelborder, borderRadius: 3 },
  actionText: { fontSize: 10, fontWeight: 'bold', fontFamily: 'monospace' },
  separator: { height: 1, backgroundColor: 'rgba(26,54,93,0.4)' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyText: { color: COLORS.textmuted, fontSize: 12, fontFamily: 'monospace', textAlign: 'center' },
});
