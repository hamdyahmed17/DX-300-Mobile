import React, { useState } from 'react';
import { View, Text, StyleSheet, useWindowDimensions, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTelemetry } from '../hooks/useTelemetry';
import { COLORS } from '../utils/colors';
import RadarPanel from '../components/RadarPanel';
import FoxHuntOverlay from '../components/FoxHuntOverlay';
import SystemLogModal from '../components/SystemLogModal';
import SettingsModal from '../components/SettingsModal';

export default function RadarScreen() {
  const { connStatus, threats, selectedId } = useTelemetry();
  const { width, height } = useWindowDimensions();
  const [showLog, setShowLog] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showFoxHunt, setShowFoxHunt] = useState(true);

  const statusColor =
    connStatus === 'connected' ? COLORS.safe :
    connStatus === 'hardware_offline' ? COLORS.warning : COLORS.danger;
  const statusLabel =
    connStatus === 'connected' ? '● CONNECTED' :
    connStatus === 'hardware_offline' ? '⚡ HW OFFLINE' : '● DISCONNECTED';

  const headerH = 44;
  const availH = height - headerH - 60; // minus header and tab bar

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>DX-300 Counter-UAS</Text>
        <Text style={[styles.status, { color: statusColor }]}>{statusLabel}</Text>
        <Text style={styles.threatCount}>{threats.length} Target{threats.length !== 1 ? 's' : ''}</Text>
        <TouchableOpacity onPress={() => setShowLog(true)} style={styles.hBtn}>
          <Text style={styles.hBtnText}>📋</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setShowSettings(true)} style={styles.hBtn}>
          <Text style={styles.hBtnText}>⚙️</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.body}>
        <RadarPanel width={width} height={availH * 0.65} />
        {showFoxHunt && <FoxHuntOverlay />}
      </View>

      <SystemLogModal visible={showLog} onClose={() => setShowLog(false)} />
      <SettingsModal visible={showSettings} onClose={() => setShowSettings(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.appbg },
  header: { height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, gap: 8, backgroundColor: COLORS.panelheader, borderBottomWidth: 1, borderBottomColor: COLORS.panelborder },
  title: { color: COLORS.textwhite, fontWeight: '900', fontSize: 12, fontFamily: 'monospace', letterSpacing: 1, flex: 1 },
  status: { fontSize: 9, fontFamily: 'monospace', fontWeight: 'bold' },
  threatCount: { color: COLORS.accent, fontSize: 11, fontFamily: 'monospace', fontWeight: 'bold' },
  hBtn: { padding: 6 },
  hBtnText: { fontSize: 16 },
  body: { flex: 1 },
});
