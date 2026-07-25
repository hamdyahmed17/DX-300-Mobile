import React from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '../utils/colors';
import SignalGraphPanel from '../components/SignalGraphPanel';
import FoxHuntOverlay from '../components/FoxHuntOverlay';
import { useTelemetry } from '../hooks/useTelemetry';

export default function SignalScreen() {
  const { width, height } = useWindowDimensions();
  const { selectedId, threats } = useTelemetry();
  const target = threats.find((t) => t.id === selectedId);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>RF Signal Profile</Text>
        {target && <Text style={styles.targetLabel}>{target.cls}</Text>}
      </View>
      <SignalGraphPanel width={width} height={240} />
      <FoxHuntOverlay />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.appbg },
  header: { height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, gap: 8, backgroundColor: COLORS.panelheader, borderBottomWidth: 1, borderBottomColor: COLORS.panelborder },
  title: { color: COLORS.textwhite, fontWeight: '900', fontSize: 12, fontFamily: 'monospace', flex: 1 },
  targetLabel: { color: COLORS.accent, fontSize: 11, fontFamily: 'monospace' },
});
