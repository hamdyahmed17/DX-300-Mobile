import React from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '../utils/colors';
import SpectrumPanel from '../components/SpectrumPanel';

export default function SpectrumScreen() {
  const { width, height } = useWindowDimensions();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>RF Spectrum Analysis</Text>
      </View>
      <SpectrumPanel width={width} height={height - 104} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.appbg },
  header: { height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, backgroundColor: COLORS.panelheader, borderBottomWidth: 1, borderBottomColor: COLORS.panelborder },
  title: { color: COLORS.textwhite, fontWeight: '900', fontSize: 12, fontFamily: 'monospace' },
});
