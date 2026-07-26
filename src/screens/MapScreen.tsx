import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '../utils/colors';
import MapPanel from '../components/MapPanel';
import ReplayModal from '../components/ReplayModal';

export default function MapScreen() {
  const [showReplay, setShowReplay] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  if (isFullscreen) {
    return (
      <View style={styles.fullscreenContainer}>
        <MapPanel isFullscreen={true} onToggleFullscreen={() => setIsFullscreen(false)} />
        <ReplayModal visible={showReplay} onClose={() => setShowReplay(false)} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Geographical Map</Text>
        <TouchableOpacity onPress={() => setIsFullscreen(true)} style={styles.fullscreenBtn}>
          <Text style={styles.fullscreenBtnText}>⛶ Fullscreen</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setShowReplay(true)} style={styles.replayBtn}>
          <Text style={styles.replayBtnText}>⏪ Replay</Text>
        </TouchableOpacity>
      </View>
      <View style={{ flex: 1 }}>
        <MapPanel isFullscreen={false} onToggleFullscreen={() => setIsFullscreen(true)} />
      </View>
      <ReplayModal visible={showReplay} onClose={() => setShowReplay(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.appbg },
  fullscreenContainer: { flex: 1, backgroundColor: COLORS.appbg },
  header: { height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, gap: 8, backgroundColor: COLORS.panelheader, borderBottomWidth: 1, borderBottomColor: COLORS.panelborder },
  title: { color: COLORS.textwhite, fontWeight: '900', fontSize: 12, fontFamily: 'monospace', flex: 1 },
  fullscreenBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 4, borderWidth: 1, borderColor: COLORS.accent, backgroundColor: 'rgba(59,130,246,0.15)' },
  fullscreenBtnText: { color: COLORS.accent, fontSize: 11, fontFamily: 'monospace', fontWeight: 'bold' },
  replayBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 4, borderWidth: 1, borderColor: COLORS.panelborder },
  replayBtnText: { color: COLORS.textbody, fontSize: 11, fontFamily: 'monospace', fontWeight: 'bold' },
});
