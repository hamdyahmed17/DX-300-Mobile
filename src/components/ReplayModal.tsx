import React, { useState, useEffect, useRef } from 'react';
import {
  Modal, View, Text, StyleSheet, TouchableOpacity, ScrollView,
} from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { useTelemetry } from '../hooks/useTelemetry';
import { getHistory, getHistoricalDrones } from '../api/http';
import { COLORS } from '../utils/colors';

interface Props { visible: boolean; onClose: () => void; }

export default function ReplayModal({ visible, onClose }: Props) {
  const { threats } = useTelemetry();
  const [selectedUasId, setSelectedUasId] = useState('');
  const [historyData, setHistoryData] = useState<any[]>([]);
  const [historicalDrones, setHistoricalDrones] = useState<string[]>([]);
  const [progress, setProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const mapRef = useRef<any>(null);

  useEffect(() => {
    if (!visible) return;
    getHistoricalDrones()
      .then((d) => d?.drones && setHistoricalDrones(d.drones))
      .catch(() => {});
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    if (threats.length > 0) setSelectedUasId(threats[0].id);
    else if (historicalDrones.length > 0) setSelectedUasId(historicalDrones[0]);
  }, [visible, threats, historicalDrones]);

  useEffect(() => {
    if (!selectedUasId) return;
    getHistory(selectedUasId)
      .then((d) => {
        if (d?.history?.length > 0) {
          setHistoryData(d.history);
        } else {
          // Mock circular track
          const mock = [];
          for (let i = 0; i < 50; i++) {
            const angle = (i / 50) * Math.PI * 2;
            mock.push({
              uas_id: selectedUasId,
              lat: 30.987 + Math.sin(angle) * 0.004,
              lon: 31.206 + Math.cos(angle) * 0.004,
              alt_geo: 50 + Math.sin(i * 0.2) * 15,
              speed_h: 12 + Math.cos(i * 0.2) * 4,
              timestamp: new Date(Date.now() - (50 - i) * 2000).toISOString(),
            });
          }
          setHistoryData(mock);
        }
      })
      .catch(() => {});
  }, [selectedUasId]);

  // Playback
  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) { setIsPlaying(false); return 0; }
        return Math.min(100, prev + speed);
      });
    }, 150);
    return () => clearInterval(interval);
  }, [isPlaying, speed]);

  const currentIdx = Math.min(historyData.length - 1, Math.floor((progress / 100) * historyData.length));
  const currentPoint = historyData[currentIdx] || {};
  const trackCoords = historyData.map((h) => ({ latitude: h.lat, longitude: h.lon }));
  const currentCoord = currentPoint.lat ? { latitude: currentPoint.lat, longitude: currentPoint.lon } : null;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>⏪ Flight Telemetry History Replay</Text>
          <TouchableOpacity onPress={onClose}><Text style={styles.closeText}>✕</Text></TouchableOpacity>
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 14, gap: 12 }}>
          {/* Target selector */}
          <Text style={styles.label}>Select Historical Flight Log Target</Text>
          <View style={styles.selectBox}>
            {[...threats.map((t) => t.id), ...historicalDrones].map((id) => (
              <TouchableOpacity
                key={id}
                onPress={() => { setSelectedUasId(id); setProgress(0); setIsPlaying(false); }}
                style={[styles.selectItem, selectedUasId === id && styles.selectItemActive]}
              >
                <Text style={[styles.selectText, selectedUasId === id && { color: COLORS.accent }]}
                  numberOfLines={1}>{id}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Replay map */}
          <View style={styles.replayMap}>
            <MapView
              ref={mapRef}
              style={StyleSheet.absoluteFillObject}
              provider={PROVIDER_GOOGLE}
              initialRegion={{ latitude: 30.987, longitude: 31.206, latitudeDelta: 0.05, longitudeDelta: 0.05 }}
            >
              {trackCoords.length > 1 && (
                <Polyline coordinates={trackCoords} strokeColor={COLORS.accent} strokeWidth={3} />
              )}
              {currentCoord && (
                <Marker coordinate={currentCoord} pinColor={COLORS.danger} title={`REPLAY: ${selectedUasId}`} />
              )}
            </MapView>
          </View>

          {/* Telemetry HUD */}
          <View style={styles.hudGrid}>
            {[
              { label: 'LATITUDE', value: currentPoint.lat ? `${currentPoint.lat.toFixed(4)}° N` : 'N/A' },
              { label: 'LONGITUDE', value: currentPoint.lon ? `${currentPoint.lon.toFixed(4)}° E` : 'N/A' },
              { label: 'ALTITUDE', value: currentPoint.alt_geo ? `${currentPoint.alt_geo.toFixed(1)}m` : 'N/A' },
              { label: 'SPEED', value: currentPoint.speed_h ? `${currentPoint.speed_h.toFixed(1)}m/s` : 'N/A' },
            ].map(({ label, value }) => (
              <View key={label} style={styles.hudItem}>
                <Text style={styles.hudLabel}>{label}</Text>
                <Text style={styles.hudValue}>{value}</Text>
              </View>
            ))}
          </View>

          {/* Progress bar */}
          <View style={styles.progressContainer}>
            <View style={styles.progressLabels}>
              <Text style={styles.progressText}>Frame {currentIdx + 1} / {historyData.length}</Text>
              <Text style={[styles.progressText, { color: COLORS.accent }]}>{Math.round(progress)}%</Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>
          </View>

          {/* Controls */}
          <View style={styles.controls}>
            <View style={styles.playControls}>
              <TouchableOpacity style={styles.playBtn} onPress={() => setIsPlaying(!isPlaying)}>
                <Text style={styles.playBtnText}>{isPlaying ? '⏸ Pause' : '▶ Play Flight Track'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.resetBtn} onPress={() => { setProgress(0); setIsPlaying(false); }}>
                <Text style={styles.resetBtnText}>↩ Reset</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.speedRow}>
              <Text style={styles.speedLabel}>SPEED:</Text>
              {[1, 2, 5, 10].map((s) => (
                <TouchableOpacity key={s} onPress={() => setSpeed(s)}
                  style={[styles.speedBtn, speed === s && styles.speedBtnActive]}>
                  <Text style={[styles.speedText, speed === s && { color: COLORS.textwhite }]}>{s}x</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity style={styles.closeFooterBtn} onPress={onClose}>
            <Text style={styles.closeFooterText}>Close Replay</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.appbg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: COLORS.panelheader, padding: 14, borderBottomWidth: 1, borderBottomColor: COLORS.panelborder },
  headerTitle: { color: COLORS.textwhite, fontWeight: 'bold', fontSize: 13, fontFamily: 'monospace' },
  closeText: { color: COLORS.textmuted, fontSize: 18, fontWeight: 'bold' },
  label: { color: COLORS.textbody, fontWeight: '600', fontSize: 12, marginBottom: 4 },
  selectBox: { borderWidth: 1, borderColor: COLORS.panelborder, borderRadius: 4, overflow: 'hidden' },
  selectItem: { padding: 10, borderBottomWidth: 1, borderBottomColor: COLORS.panelborder },
  selectItemActive: { backgroundColor: 'rgba(59,130,246,0.1)' },
  selectText: { color: COLORS.textbody, fontSize: 11, fontFamily: 'monospace' },
  replayMap: { height: 200, borderRadius: 6, overflow: 'hidden', borderWidth: 1, borderColor: COLORS.panelborder },
  hudGrid: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: COLORS.appbg, borderWidth: 1, borderColor: COLORS.panelborder, borderRadius: 4, padding: 8, gap: 8 },
  hudItem: { flex: 1, minWidth: '45%' },
  hudLabel: { color: COLORS.textmuted, fontSize: 9, fontFamily: 'monospace', textTransform: 'uppercase' },
  hudValue: { color: COLORS.textwhite, fontSize: 13, fontWeight: 'bold', fontFamily: 'monospace' },
  progressContainer: { gap: 4 },
  progressLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  progressText: { color: COLORS.textbody, fontSize: 11, fontFamily: 'monospace' },
  progressTrack: { height: 8, backgroundColor: COLORS.appbg, borderRadius: 4, borderWidth: 1, borderColor: COLORS.panelborder },
  progressFill: { height: '100%', backgroundColor: COLORS.accent, borderRadius: 4 },
  controls: { gap: 10 },
  playControls: { flexDirection: 'row', gap: 8 },
  playBtn: { flex: 1, backgroundColor: COLORS.accent, paddingVertical: 10, borderRadius: 4, alignItems: 'center' },
  playBtnText: { color: COLORS.textwhite, fontWeight: 'bold', fontSize: 12, fontFamily: 'monospace' },
  resetBtn: { paddingHorizontal: 14, paddingVertical: 10, backgroundColor: 'rgba(30,41,59,1)', borderRadius: 4, borderWidth: 1, borderColor: COLORS.panelborder, alignItems: 'center' },
  resetBtnText: { color: COLORS.textbody, fontWeight: '600', fontSize: 12, fontFamily: 'monospace' },
  speedRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  speedLabel: { color: COLORS.textmuted, fontSize: 10, fontFamily: 'monospace' },
  speedBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 3, borderWidth: 1, borderColor: COLORS.panelborder, backgroundColor: COLORS.appbg },
  speedBtnActive: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  speedText: { color: COLORS.textmuted, fontWeight: 'bold', fontFamily: 'monospace', fontSize: 11 },
  footer: { backgroundColor: COLORS.panelheader, padding: 12, borderTopWidth: 1, borderTopColor: COLORS.panelborder, alignItems: 'flex-end' },
  closeFooterBtn: { paddingHorizontal: 16, paddingVertical: 7, backgroundColor: 'rgba(30,41,59,1)', borderRadius: 4, borderWidth: 1, borderColor: COLORS.panelborder },
  closeFooterText: { color: COLORS.textbody, fontWeight: '600', fontSize: 12 },
});
