import React, { useRef, useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import MapView, { Marker, Polyline, Circle } from 'react-native-maps';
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

// Interactive Pure React Native Vector Fallback Map (Dependency-Free)
function TacticalVectorMap({ threats, baseLat, baseLon, selectedId, setSelectedId }: any) {
  const mapSize = 340;
  const center = mapSize / 2;
  const scale = 0.15; // pixels per meter approx

  const severityColor = (t: Threat) =>
    t.severity === 1 ? COLORS.danger : t.severity === 4 ? COLORS.safe : COLORS.warning;

  const ring500Radius = 500 * scale;
  const ring1000Radius = 1000 * scale;

  return (
    <View style={styles.fallbackContainer}>
      <View style={{ width: mapSize, height: mapSize, backgroundColor: '#091322', borderRadius: 8, overflow: 'hidden', position: 'relative' }}>
        {/* Tactical Grid Lines */}
        <View style={{ position: 'absolute', top: 0, bottom: 0, left: center - 0.5, width: 1, backgroundColor: '#1E293B' }} />
        <View style={{ position: 'absolute', left: 0, right: 0, top: center - 0.5, height: 1, backgroundColor: '#1E293B' }} />

        {/* 500m Geofence Ring */}
        <View
          style={{
            position: 'absolute',
            left: center - ring500Radius,
            top: center - ring500Radius,
            width: ring500Radius * 2,
            height: ring500Radius * 2,
            borderRadius: ring500Radius,
            borderWidth: 1,
            borderColor: `${COLORS.accent}90`,
            borderStyle: 'dashed',
          }}
        />

        {/* 1000m Critical Ring */}
        <View
          style={{
            position: 'absolute',
            left: center - ring1000Radius,
            top: center - ring1000Radius,
            width: ring1000Radius * 2,
            height: ring1000Radius * 2,
            borderRadius: ring1000Radius,
            borderWidth: 1,
            borderColor: `${COLORS.danger}90`,
            borderStyle: 'dashed',
          }}
        />

        <Text style={{ position: 'absolute', left: center + 5, top: center - ring500Radius + 2, color: COLORS.accent, fontSize: 9, fontFamily: 'monospace' }}>
          500m GEOFENCE
        </Text>
        <Text style={{ position: 'absolute', left: center + 5, top: center - ring1000Radius + 2, color: COLORS.danger, fontSize: 9, fontFamily: 'monospace' }}>
          1000m CRITICAL
        </Text>

        {/* Base Station Marker */}
        <View style={{ position: 'absolute', left: center - 6, top: center - 6, width: 12, height: 12, borderRadius: 6, backgroundColor: COLORS.accent, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: '#FFF' }} />
        </View>
        <Text style={{ position: 'absolute', left: center + 8, top: center - 6, color: COLORS.accent, fontSize: 9, fontWeight: 'bold', fontFamily: 'monospace' }}>
          BASE STATION
        </Text>

        {/* Threat Markers */}
        {threats.map((t: Threat) => {
          const dLat = (t.lat - baseLat) * 111000;
          const dLon = (t.lng - baseLon) * 111000 * Math.cos((baseLat * Math.PI) / 180);
          const x = center + dLon * scale;
          const y = center - dLat * scale;
          const color = severityColor(t);
          const isSel = t.id === selectedId;
          const dotSize = isSel ? 14 : 10;

          return (
            <TouchableOpacity
              key={t.id}
              onPress={() => setSelectedId(t.id)}
              style={{
                position: 'absolute',
                left: x - dotSize / 2,
                top: y - dotSize / 2,
                flexDirection: 'row',
                alignItems: 'center',
                zIndex: isSel ? 20 : 10,
              }}
            >
              <View
                style={{
                  width: dotSize,
                  height: dotSize,
                  borderRadius: dotSize / 2,
                  backgroundColor: color,
                  borderWidth: isSel ? 2 : 1,
                  borderColor: isSel ? '#FFFFFF' : 'rgba(0,0,0,0.5)',
                }}
              />
              <Text
                style={{
                  marginLeft: 4,
                  color: COLORS.textwhite,
                  fontSize: 9,
                  fontWeight: 'bold',
                  fontFamily: 'monospace',
                  backgroundColor: 'rgba(6,11,20,0.7)',
                  paddingHorizontal: 3,
                  borderRadius: 2,
                }}
                numberOfLines={1}
              >
                {t.id.slice(0, 10)} ({Math.round(t.distance)}m)
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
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
