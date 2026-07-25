import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '../utils/colors';
import ThreatListPanel from '../components/ThreatListPanel';

export default function ThreatListScreen() {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ThreatListPanel />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.appbg },
});
