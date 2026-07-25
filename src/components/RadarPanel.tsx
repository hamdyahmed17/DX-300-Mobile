import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { Canvas, Group, Circle, Line, Path, Skia, Paint } from '@shopify/react-native-skia';
import { useTelemetry } from '../hooks/useTelemetry';
import { COLORS } from '../utils/colors';

interface Props {
  width: number;
  height: number;
}

export default function RadarPanel({ width, height }: Props) {
  const { threats, geofenceRadius } = useTelemetry();
  const sweepAngleRef = useRef(-Math.PI / 2);
  const animRef = useRef<number | null>(null);

  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(cx, cy) - 30;
  const rMax = geofenceRadius || 500;

  // Build ring paths
  const rings = [1, 2, 3, 4].map((i) => {
    const path = Skia.Path.Make();
    path.addCircle(cx, cy, (radius / 4) * i);
    return path;
  });

  // Compass lines
  const compassLines = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
    const angle = i * (Math.PI / 4);
    return {
      x1: cx, y1: cy,
      x2: cx + Math.cos(angle) * radius,
      y2: cy + Math.sin(angle) * radius,
      dashed: i % 2 !== 0,
    };
  });

  return (
    <View style={[styles.container, { width, height }]}>
      <Canvas style={{ flex: 1 }}>
        {/* Concentric rings */}
        {rings.map((path, i) => (
          <Path key={i} path={path} color="transparent"
            style="stroke" strokeWidth={1}
            paint={(() => { const p = Skia.Paint(); p.setColor(Skia.Color('rgba(59,130,246,0.25)')); p.setStyle(1); p.setStrokeWidth(1); return p; })()}
          />
        ))}

        {/* Center marker */}
        <Circle cx={cx} cy={cy} r={4} color={COLORS.textwhite} />
        <Circle cx={cx} cy={cy} r={9} color="transparent"
          paint={(() => { const p = Skia.Paint(); p.setColor(Skia.Color(COLORS.accent)); p.setStyle(1); p.setStrokeWidth(2.5); return p; })()}
        />

        {/* Threat dots */}
        {threats.map((t) => {
          const tR = Math.min((t.distance / rMax) * radius, radius);
          const tAngle = (t.bearing - 90) * (Math.PI / 180);
          const tx = cx + Math.cos(tAngle) * tR;
          const ty = cy + Math.sin(tAngle) * tR;
          const color = t.severity === 1 ? COLORS.danger : t.severity === 4 ? COLORS.safe : COLORS.warning;

          return (
            <Group key={t.id}>
              <Circle cx={tx} cy={ty} r={5} color={color} />
            </Group>
          );
        })}
      </Canvas>

      {/* Overlay labels */}
      <View style={styles.compassN}><Text style={styles.compassText}>N 0°</Text></View>
      <View style={styles.compassS}><Text style={styles.compassText}>S 180°</Text></View>
      <View style={styles.legendBox}>
        <Text style={[styles.legendText, { color: COLORS.danger }]}>● Hostile</Text>
        <Text style={[styles.legendText, { color: COLORS.warning }]}>● Caution</Text>
        <Text style={[styles.legendText, { color: COLORS.safe }]}>● Friendly</Text>
      </View>

      <View style={styles.titleBox}>
        <Text style={styles.title}>Radar View (360° Tactical Scope)</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: COLORS.appbg, position: 'relative' },
  compassN: { position: 'absolute', top: 8, alignSelf: 'center' },
  compassS: { position: 'absolute', bottom: 8, alignSelf: 'center' },
  compassText: { color: COLORS.highlight, fontSize: 10, fontWeight: 'bold', fontFamily: 'monospace' },
  legendBox: { position: 'absolute', top: 40, left: 8, backgroundColor: 'rgba(6,11,20,0.8)', padding: 6, borderRadius: 4, gap: 2 },
  legendText: { fontSize: 10, fontWeight: 'bold', fontFamily: 'monospace' },
  titleBox: { position: 'absolute', top: 8, left: 8, backgroundColor: 'rgba(6,11,20,0.8)', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 4 },
  title: { color: COLORS.textwhite, fontSize: 11, fontWeight: 'bold' },
});
