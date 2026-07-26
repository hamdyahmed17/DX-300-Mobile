import React, { useRef, useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import MapView, { Marker, Polyline, Circle } from 'react-native-maps';
import Svg, { Circle as SvgCircle, Line, G, Text as SvgText, Rect, Path } from 'react-native-svg';
import { useTelemetry, Threat } from '../hooks/useTelemetry';
import { COLORS } from '../utils/colors';

interface MapPanelProps {
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

// Error Boundary for MapView to prevent native crashes
class MapErrorBoundary extends (React.Component as any) {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(err: any) { console.warn('MapView Error Catch:', err); }
  render() {
    const p = this.props as any;
    if ((this.state as any).hasError) return p.fallback;
    return p.children;
  }
}

// Interactive Vector Fallback Map when native MapView is uninitialized/unsupported
function TacticalVectorMap({ threats, baseLat, baseLon, selectedId, setSelectedId }: any) {
  const mapSize = 340;
  const center = mapSize / 2;
  const scale = 0.15; // pixels per meter approx

  const severityColor = (t: Threat) =>
    t.severity === 1 ? COLORS.danger : t.severity === 4 ? COLORS.safe : COLORS.warning;

  return (
    <View style={styles.fallbackContainer}>
      <Svg width={mapSize} height={mapSize} style={{ backgroundColor: '#091322', borderRadius: 8 }}>
        {/* Tactical Grid Lines */}
        <Line x1={center} y1={0} x2={center} y2={mapSize} stroke="#1E293B" strokeWidth={1} strokeDasharray="4 4" />
        <Line x1={0} y1={center} x2={mapSize} y2={center} stroke="#1E293B" strokeWidth={1} strokeDasharray="4 4" />

        {/* 500m & 1000m Geofence Rings */}
        <SvgCircle cx={center} cy={center} r={500 * scale} stroke={COLORS.accent} strokeWidth={1} strokeDasharray="4 4" fill="none" opacity={0.6} />
        <SvgCircle cx={center} cy={center} r={1000 * scale} stroke={COLORS.danger} strokeWidth={1} strokeDasharray="4 4" fill="none" opacity={0.6} />
        
        <SvgText x={center + 5} y={center - 500 * scale + 12} fill={COLORS.accent} fontSize={9} fontFamily="monospace">500m GEOFENCE</SvgText>
        <SvgText x={center + 5} y={center - 1000 * scale + 12} fill={COLORS.danger} fontSize={9} fontFamily="monospace">1000m CRITICAL</SvgText>

        {/* Base Station */}
        <G x={center} y={center}>
          <SvgCircle r={8} fill={COLORS.accent} opacity={0.3} />
          <SvgCircle r={4} fill={COLORS.accent} />
          <SvgText x={10} y={4} fill={COLORS.accent} fontSize={10} fontWeight="bold" fontFamily="monospace">BASE STATION</SvgText>
        </G>

        {/* Threat Markers */}
        {threats.map((t: Threat) => {
          const dLat = (t.lat - baseLat) * 111000;
          const dLon = (t.lng - baseLon) * 111000 * Math.cos((baseLat * Math.PI) / 180);
          const x = center + dLon * scale;
          const y = center - dLat * scale;
          const color = severityColor(t);
          const isSel = t.id === selectedId;

          return (
            <G key={t.id} x={x} y={y} onPress={() => setSelectedId(t.id)}>
              {/* Uncertainty circle */}
              {t.is_estimated && (
                <SvgCircle r={(t.uncertainty || 70) * scale} stroke={COLORS.highlight} strokeWidth={1} strokeDasharray="2 2" fill={COLORS.highlight} fillOpacity={0.1} />
              )}
              {/* Target Dot */}
              <SvgCircle r={isSel ? 9 : 6} fill={color} stroke={isSel ? COLORS.textwhite : 'none'} strokeWidth={2} />
              <SvgText x={12} y={3} fill={COLORS.textwhite} fontSize={10} fontWeight="bold" fontFamily="monospace">
                {t.id.slice(0, 10)} ({Math.round(t.distance)}m)
              </SvgText>
            </G>
          );
        })}
      </Svg>
      <Text style={styles.fallbackNotice}>📡 Tactical Vector Map (Crash-Safe Mode Active)</Text>
    </View>
  );
}

export default function MapPanel({ isFullscreen, onToggleFullscreen }: MapPanelProps) {
  const { threats, userLocation, selectedId, setSelectedId } = useTelemetry();
  const mapRef = useRef<any>(null);
  const [isTrackingTarget, setIsTrackingTarget] = useState(false);

  const [baseLat, baseLon] = userLocation;

  // Pan to selected target
  useEffect(() => {
    if (!isTrackingTarget || !selectedId) return;
    const target = threats.find((t) => t.id === selectedId);
    if (target && mapRef.current) {
      mapRef.current.animateToRegion({
        latitude: target.lat,
        longitude: target.lng,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      }, 500);
    }
  }, [threats, selectedId, isTrackingTarget]);

  const severityColor = (t: Threat) =>
    t.severity === 1 ? COLORS.danger : t.severity === 4 ? COLORS.safe : COLORS.warning;

  const darkMapStyle = [
    { elementType: 'geometry', stylers: [{ color: '#0d1b2a' }] },
    { elementType: 'labels.text.fill', stylers: [{ color: '#64748b' }] },
    { elementType: 'labels.text.stroke', stylers: [{ color: '#0d1b2a' }] },
    { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#1a365d' }] },
    { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#060b14' }] },
  ];

  return (
    <View style={styles.container}>
      <MapErrorBoundary
        fallback={
          <TacticalVectorMap
            threats={threats}
            baseLat={baseLat}
            baseLon={baseLon}
            selectedId={selectedId}
            setSelectedId={setSelectedId}
          />
        }
      >
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFillObject}
          customMapStyle={darkMapStyle}
          initialRegion={{
            latitude: baseLat,
            longitude: baseLon,
            latitudeDelta: 0.05,
            longitudeDelta: 0.05,
          }}
          onPanDrag={() => setIsTrackingTarget(false)}
        >
          {/* Base station marker */}
          <Marker
            coordinate={{ latitude: baseLat, longitude: baseLon }}
            title="BASE STATION"
            pinColor={COLORS.accent}
          />

          {/* Geofence rings */}
          <Circle
            center={{ latitude: baseLat, longitude: baseLon }}
            radius={500}
            strokeColor={`${COLORS.accent}80`}
            strokeWidth={1}
            fillColor="transparent"
            lineDashPattern={[5, 5]}
          />
          <Circle
            center={{ latitude: baseLat, longitude: baseLon }}
            radius={1000}
            strokeColor={`${COLORS.danger}80`}
            strokeWidth={1}
            fillColor="transparent"
            lineDashPattern={[5, 5]}
          />

          {/* Drone markers */}
          {threats.map((t) => (
            <React.Fragment key={t.id}>
              {/* Uncertainty circle */}
              {t.is_estimated && (
                <Circle
                  center={{ latitude: t.lat, longitude: t.lng }}
                  radius={t.uncertainty || 70}
                  strokeColor={`${COLORS.highlight}60`}
                  strokeWidth={1}
                  fillColor={`${COLORS.highlight}18`}
                  lineDashPattern={[4, 4]}
                />
              )}

              {/* Trajectory prediction */}
              {t.ai?.predicted_points && (
                <Polyline
                  coordinates={[
                    { latitude: t.lat, longitude: t.lng },
                    { latitude: t.ai.predicted_points['10s'].lat, longitude: t.ai.predicted_points['10s'].lon },
                    { latitude: t.ai.predicted_points['30s'].lat, longitude: t.ai.predicted_points['30s'].lon },
                    { latitude: t.ai.predicted_points['60s'].lat, longitude: t.ai.predicted_points['60s'].lon },
                  ]}
                  strokeColor="#F0ABFC"
                  strokeWidth={2}
                  lineDashPattern={[4, 6]}
                />
              )}

              {/* Drone marker */}
              <Marker
                coordinate={{ latitude: t.lat, longitude: t.lng }}
                title={t.cls}
                description={`${Math.round(t.distance)}m · ${t.ai?.ai_threat_class || ''}`}
                pinColor={severityColor(t)}
                onPress={() => setSelectedId(t.id)}
              />
            </React.Fragment>
          ))}
        </MapView>
      </MapErrorBoundary>

      {/* Control Header Overlay */}
      <View style={styles.header}>
        <Text style={styles.headerText}>
          {isFullscreen ? '🗺️ Fullscreen Tactical Map' : 'Geographical Map View'}
        </Text>
        
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <TouchableOpacity
            style={[styles.trackBtn, isTrackingTarget && styles.trackBtnActive]}
            onPress={() => setIsTrackingTarget(!isTrackingTarget)}
          >
            <Text style={styles.trackBtnText}>{isTrackingTarget ? '🔒 CAM LOCK' : '✋ FREE PAN'}</Text>
          </TouchableOpacity>

          {onToggleFullscreen && (
            <TouchableOpacity style={styles.fullscreenBtn} onPress={onToggleFullscreen}>
              <Text style={styles.fullscreenBtnText}>
                {isFullscreen ? '↙ EXIT FULL' : '⛶ FULLSCREEN'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.appbg },
  header: {
    position: 'absolute', top: 12, left: 12, right: 12,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    zIndex: 10,
  },
  headerText: {
    color: COLORS.textwhite, fontSize: 12, fontWeight: 'bold', fontFamily: 'monospace',
    backgroundColor: 'rgba(6,11,20,0.85)', paddingHorizontal: 8, paddingVertical: 4,
    borderRadius: 4, borderWidth: 1, borderColor: COLORS.panelborder,
  },
  trackBtn: {
    backgroundColor: 'rgba(30,41,59,0.9)', borderWidth: 1, borderColor: COLORS.panelborder,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 4,
  },
  trackBtnActive: { borderColor: COLORS.safe, backgroundColor: 'rgba(16,185,129,0.2)' },
  trackBtnText: { color: COLORS.textbody, fontSize: 10, fontWeight: 'bold', fontFamily: 'monospace' },
  fullscreenBtn: {
    backgroundColor: 'rgba(59,130,246,0.2)', borderWidth: 1, borderColor: COLORS.accent,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 4,
  },
  fullscreenBtnText: { color: COLORS.accent, fontSize: 10, fontWeight: 'bold', fontFamily: 'monospace' },
  fallbackContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.appbg, padding: 10 },
  fallbackNotice: { color: COLORS.textmuted, fontSize: 10, fontFamily: 'monospace', marginTop: 8 },
});
