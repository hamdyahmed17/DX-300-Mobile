import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '../utils/colors';
import MapPanel from '../components/MapPanel';
import ReplayModal from '../components/ReplayModal';

export default function MapScreen() {
  const [showReplay, setShowReplay] = useState(false);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Geographical Map</Text>
        <TouchableOpacity onPress={() => setShowReplay(true)} style={styles.replayBtn}>
          <Text style={styles.replayBtnText}>⏪ Replay</Text>
        </TouchableOpacity>
      </View>
      <View style={{ flex: 1 }}>
        <MapPanel />
      </View>
      <ReplayModal visible={showReplay} onClose={() => setShowReplay(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.appbg },
  header: { height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, backgroundColor: COLORS.panelheader, borderBottomWidth: 1, borderBottomColor: COLORS.panelborder },
  title: { color: COLORS.textwhite, fontWeight: '900', fontSize: 12, fontFamily: 'monospace', flex: 1 },
  replayBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 4, borderWidth: 1, borderColor: COLORS.panelborder },
  replayBtnText: { color: COLORS.textbody, fontSize: 11, fontFamily: 'monospace', fontWeight: 'bold' },
});
