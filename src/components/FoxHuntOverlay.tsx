import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { useTelemetry } from '../hooks/useTelemetry';
import { COLORS } from '../utils/colors';
import { Audio } from 'expo-av';

export default function FoxHuntOverlay() {
  const { threats, selectedId, geofenceRadius } = useTelemetry();
  const [visible, setVisible] = useState(true);
  const [muted, setMuted] = useState(false);
  const [history, setHistory] = useState<number[]>([]);

  const target = threats.find((t) => t.id === selectedId) || threats[0] || null;
  const rssi = target?.rssi ?? -105;
  const pct = Math.max(0, Math.min(100, ((rssi + 110) / 75) * 100));
  const distance = target?.distance ? Math.round(target.distance) : null;
  const bearing = target?.bearing != null ? Math.round(target.bearing) : null;

  // Track RSSI history
  useEffect(() => {
    if (!target) return;
    setHistory((prev) => [...prev, rssi].slice(-20));
  }, [rssi, target?.id]);

  // Audio proximity beeper
  useEffect(() => {
    if (muted || !target || !visible) return;
    let soundObj: Audio.Sound | null = null;
    const playTone = async () => {
      try {
        const { sound } = await Audio.Sound.createAsync(
          { uri: `data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAA==` },
          { shouldPlay: true, volume: 0.1 }
        );
        soundObj = sound;
        setTimeout(() => sound.unloadAsync(), 200);
      } catch (_) {}
    };
    playTone();
    return () => { if (soundObj) soundObj.unloadAsync(); };
  }, [Math.round(pct / 5)]);

  if (!visible || !target) return null;

  let themeColor = COLORS.safe;
  let statusText = 'SIGNAL LOCKED';
  let proxBadge = 'FAR DISTANCE';
  if (pct < 35) { themeColor = COLORS.danger; statusText = 'WEAK SEARCH'; proxBadge = 'OUTER PERIMETER'; }
  else if (pct < 70) { themeColor = COLORS.warning; statusText = 'TRACKING'; proxBadge = 'APPROACHING'; }
  else { themeColor = COLORS.safe; statusText = 'CRITICAL PROXIMITY'; proxBadge = 'CLOSE TARGET'; }

  const segments = [...Array(12)].map((_, i) => {
    const segPct = ((i + 1) / 12) * 100;
    const isActive = pct >= segPct;
    const segColor = i > 7 ? COLORS.danger : i > 4 ? COLORS.warning : COLORS.safe;
    return { isActive, segColor };
  });

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={[styles.pingDot, { backgroundColor: themeColor }]} />
          <Text style={styles.headerTitle}>📡 FOX HUNT RADAR</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={() => setMuted(!muted)} style={styles.muteBtn}>
            <Text style={{ color: muted ? COLORS.textmuted : COLORS.accent, fontSize: 12 }}>
              {muted ? '🔇' : '🔊'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setVisible(false)} style={styles.closeBtn}>
            <Text style={styles.closeBtnText}>✕</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Target ID */}
      <View style={styles.targetRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.targetCls, { color: COLORS.accent }]}>⊕ {target.cls}</Text>
          <Text style={styles.targetId} numberOfLines={1}>{target.id}</Text>
        </View>
        <View style={[styles.statusBadge, { borderColor: themeColor, backgroundColor: `${themeColor}15` }]}>
          <Text style={[styles.statusText, { color: themeColor }]}>{statusText}</Text>
          <Text style={[styles.freqText, { color: COLORS.textmuted }]}>{target.frequency || 'Sub-GHz RF'}</Text>
        </View>
      </View>

      {/* RSSI large display */}
      <View style={styles.rssiRow}>
        <View>
          <Text style={styles.rssiLabel}>RF Signal Strength</Text>
          <View style={styles.rssiValue}>
            <Text style={[styles.rssiNumber, { color: themeColor }]}>{rssi}</Text>
            <Text style={styles.rssiUnit}>dBm</Text>
          </View>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.snrText}>SNR: <Text style={{ color: COLORS.safe }}>+{((rssi + 120) * 0.18).toFixed(1)}dB</Text></Text>
          <Text style={styles.proxText}>PROX: <Text style={{ color: COLORS.textwhite, fontWeight: 'bold' }}>{proxBadge}</Text></Text>
        </View>
      </View>

      {/* Segment bar */}
      <View style={styles.segBar}>
        {segments.map(({ isActive, segColor }, i) => (
          <View key={i} style={[styles.seg, { backgroundColor: isActive ? segColor : '#0D1B2E', opacity: isActive ? 1 : 0.25 }]} />
        ))}
      </View>

      {/* Metrics grid */}
      <View style={styles.metricsGrid}>
        <View style={styles.metricItem}>
          <Text style={styles.metricLabel}>Est. Dist</Text>
          <Text style={styles.metricValue}>📏 {distance != null ? `${distance}m` : 'N/A'}</Text>
        </View>
        <View style={[styles.metricItem, styles.metricBorder]}>
          <Text style={styles.metricLabel}>Bearing</Text>
          <Text style={styles.metricValue}>{bearing != null ? `${bearing}°` : 'N/A'}</Text>
        </View>
        <View style={styles.metricItem}>
          <Text style={styles.metricLabel}>Velocity</Text>
          <Text style={styles.metricValue}>{target.speed ? `${target.speed}m/s` : '—'}</Text>
        </View>
      </View>

      {/* RSSI sparkline */}
      {history.length > 2 && (
        <View style={styles.sparklineContainer}>
          <Text style={styles.sparklineLabel}>SIGNAL TREND (20s)</Text>
          <View style={styles.sparkline}>
            {history.map((val, i) => {
              const barH = Math.max(2, ((val + 110) / 75) * 28);
              return (
                <View key={i} style={[styles.sparkBar, { height: barH, backgroundColor: themeColor }]} />
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(7,13,24,0.97)',
    borderWidth: 1, borderColor: 'rgba(30,58,138,0.6)',
    borderRadius: 12, padding: 12, margin: 8,
    shadowColor: COLORS.accent, shadowOpacity: 0.2, shadowRadius: 10, elevation: 8,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: COLORS.panelborder },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pingDot: { width: 10, height: 10, borderRadius: 5 },
  headerTitle: { color: COLORS.textwhite, fontSize: 11, fontWeight: '900', fontFamily: 'monospace', letterSpacing: 1 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  muteBtn: { padding: 4 },
  closeBtn: { width: 20, height: 20, borderRadius: 4, backgroundColor: 'rgba(30,41,59,0.8)', alignItems: 'center', justifyContent: 'center' },
  closeBtnText: { color: COLORS.textmuted, fontSize: 10 },
  targetRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(11,21,40,1)', borderRadius: 8, padding: 8, borderWidth: 1, borderColor: COLORS.panelborder, marginBottom: 8, gap: 8 },
  targetCls: { fontSize: 9, fontWeight: 'bold', fontFamily: 'monospace' },
  targetId: { color: COLORS.textwhite, fontSize: 12, fontWeight: '900', fontFamily: 'monospace' },
  statusBadge: { borderWidth: 1, borderRadius: 4, padding: 5, alignItems: 'flex-end' },
  statusText: { fontSize: 8, fontWeight: 'bold', fontFamily: 'monospace' },
  freqText: { fontSize: 8, fontFamily: 'monospace', marginTop: 2 },
  rssiRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 8 },
  rssiLabel: { color: COLORS.textmuted, fontSize: 8, fontWeight: 'bold', fontFamily: 'monospace' },
  rssiValue: { flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  rssiNumber: { fontSize: 36, fontWeight: '900', fontFamily: 'monospace', letterSpacing: -2 },
  rssiUnit: { color: COLORS.textmuted, fontSize: 11, fontFamily: 'monospace', marginBottom: 4 },
  snrText: { color: COLORS.textbody, fontSize: 10, fontFamily: 'monospace' },
  proxText: { color: COLORS.textmuted, fontSize: 9, fontFamily: 'monospace', marginTop: 2 },
  segBar: { flexDirection: 'row', gap: 2, height: 8, backgroundColor: '#040810', padding: 1, borderRadius: 4, borderWidth: 1, borderColor: '#1A2C4C', marginBottom: 8 },
  seg: { flex: 1, borderRadius: 2 },
  metricsGrid: { flexDirection: 'row', backgroundColor: 'rgba(9,19,34,1)', borderRadius: 8, padding: 8, borderWidth: 1, borderColor: 'rgba(22,43,77,1)', marginBottom: 8 },
  metricItem: { flex: 1, alignItems: 'center' },
  metricBorder: { borderLeftWidth: 1, borderRightWidth: 1, borderColor: COLORS.panelborder },
  metricLabel: { color: COLORS.textmuted, fontSize: 8, fontFamily: 'monospace', textTransform: 'uppercase', marginBottom: 2 },
  metricValue: { color: COLORS.textwhite, fontSize: 11, fontWeight: 'bold', fontFamily: 'monospace' },
  sparklineContainer: { marginTop: 2 },
  sparklineLabel: { color: COLORS.textmuted, fontSize: 8, fontFamily: 'monospace', marginBottom: 3 },
  sparkline: { flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 32, backgroundColor: '#050C16', borderRadius: 4, borderWidth: 1, borderColor: '#162744', padding: 3 },
  sparkBar: { flex: 1, borderRadius: 1, opacity: 0.85 },
});
