import React, { useRef, useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import MapView, { Marker, Polyline, Circle, PROVIDER_GOOGLE } from 'react-native-maps';
import { useTelemetry, Threat } from '../hooks/useTelemetry';
import { COLORS } from '../utils/colors';

export default function MapPanel() {
  const { threats, userLocation, selectedId, setSelectedId } = useTelemetry();
  const mapRef = useRef<any>(null);
  const [mapStyle, setMapStyle] = useState<'dark' | 'satellite'>('dark');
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
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFillObject}
        provider={PROVIDER_GOOGLE}
        customMapStyle={darkMapStyle}
        initialRegion={{
          latitude: baseLat,
          longitude: baseLon,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
        onPanDrag={() => setIsTrackingTarget(false)}
      >
        {/* Base marker */}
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

            {/* Drone dot */}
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

      {/* Header overlay */}
      <View style={styles.header}>
        <Text style={styles.headerText}>Geographical Map View</Text>
        <TouchableOpacity
          style={[styles.trackBtn, isTrackingTarget && styles.trackBtnActive]}
          onPress={() => setIsTrackingTarget(!isTrackingTarget)}
        >
          <Text style={styles.trackBtnText}>{isTrackingTarget ? '🔒 CAM LOCK' : '✋ FREE PAN'}</Text>
        </TouchableOpacity>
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
    color: COLORS.textwhite, fontSize: 13, fontWeight: 'bold',
    backgroundColor: 'rgba(6,11,20,0.85)', paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 4,
  },
  trackBtn: {
    backgroundColor: 'rgba(30,41,59,0.9)', borderWidth: 1, borderColor: COLORS.panelborder,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 4,
  },
  trackBtnActive: { borderColor: COLORS.safe, backgroundColor: 'rgba(16,185,129,0.2)' },
  trackBtnText: { color: COLORS.textbody, fontSize: 10, fontWeight: 'bold', fontFamily: 'monospace' },
});
