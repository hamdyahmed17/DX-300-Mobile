import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Canvas, Path, Skia, Group } from '@shopify/react-native-skia';
import { useTelemetry } from '../hooks/useTelemetry';
import { COLORS } from '../utils/colors';

interface Props { width: number; height: number; }

type ViewMode = 'WATERFALL' | 'HEATMAP';
type Colormap = 'VIRIDIS' | 'INFERNO' | 'PLASMA';

export default function SpectrumPanel({ width, height }: Props) {
  const { threats, spectrumData, selectedId } = useTelemetry();
  const [viewMode, setViewMode] = useState<ViewMode>('HEATMAP');
  const [colormap, setColormap] = useState<Colormap>('VIRIDIS');
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(cx, cy) - 20;
  const rMax = 500;
  const time = Date.now() / 1000;

  // Build heatmap paths for HEATMAP mode
  const heatPaths = threats.map((t, idx) => {
    const tR = Math.min((t.distance / rMax) * radius, radius);
    const tAngle = (t.bearing - 90) * (Math.PI / 180);
    const tx = cx + Math.cos(tAngle) * tR;
    const ty = cy + Math.sin(tAngle) * tR;
    const heatRadius = 50 + Math.sin(time * 3 + idx) * 5;
    const path = Skia.Path.Make();
    path.addCircle(tx, ty, heatRadius);
    return { path, tx, ty, cls: t.cls };
  });

  return (
    <View style={[styles.container, { width, height }]}>
      {/* Mode toggle */}
      <View style={styles.toggleRow}>
        {(['WATERFALL', 'HEATMAP'] as ViewMode[]).map((m) => (
          <TouchableOpacity key={m} onPress={() => setViewMode(m)}
            style={[styles.toggleBtn, viewMode === m && styles.toggleBtnActive]}>
            <Text style={[styles.toggleText, viewMode === m && { color: COLORS.textwhite }]}>
              {m === 'WATERFALL' ? '〰 Waterfall' : '🔥 Heatmap'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Canvas style={{ flex: 1 }}>
        {/* Concentric rings for heatmap */}
        {viewMode === 'HEATMAP' && [1, 2, 3, 4].map((i) => {
          const rp = Skia.Path.Make();
          rp.addCircle(cx, cy, (radius / 4) * i);
          const paint = Skia.Paint();
          paint.setColor(Skia.Color('rgba(26,54,93,0.5)'));
          paint.setStyle(1);
          paint.setStrokeWidth(1);
          return <Path key={i} path={rp} paint={paint} color="transparent" style="stroke" strokeWidth={1} />;
        })}

        {/* Heat blobs */}
        {viewMode === 'HEATMAP' && heatPaths.map(({ path, tx, ty, cls }, idx) => {
          const paint = Skia.Paint();
          const grad = Skia.Shader.MakeRadialGradient(
            { x: tx, y: ty }, 55,
            [
              Skia.Color('rgba(239,68,68,0.85)'),
              Skia.Color('rgba(245,158,11,0.45)'),
              Skia.Color('rgba(59,130,246,0.15)'),
              Skia.Color('rgba(6,11,20,0)'),
            ],
            [0, 0.35, 0.7, 1],
            0
          );
          if (grad) paint.setShader(grad);
          return <Path key={idx} path={path} paint={paint} />;
        })}

        {/* Center marker */}
        {viewMode === 'HEATMAP' && (() => {
          const cp = Skia.Path.Make(); cp.addCircle(cx, cy, 4);
          const cp2 = Skia.Path.Make(); cp2.addCircle(cx, cy, 8);
          const paint2 = Skia.Paint(); paint2.setColor(Skia.Color(COLORS.accent)); paint2.setStyle(1); paint2.setStrokeWidth(2);
          return (
            <Group>
              <Path path={cp} color={COLORS.textwhite} />
              <Path path={cp2} paint={paint2} color="transparent" style="stroke" strokeWidth={2} />
            </Group>
          );
        })()}
      </Canvas>

      {/* No data label */}
      {viewMode === 'HEATMAP' && threats.length === 0 && (
        <View style={styles.noData}>
          <Text style={styles.noDataText}>NO TARGET DENSITY DETECTED</Text>
        </View>
      )}

      <Text style={styles.modeLabel}>
        {viewMode === 'HEATMAP' ? '2D SPATIAL DRONE DENSITY' : `COLOR: ${colormap} | LIVE`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: COLORS.appbg, position: 'relative' },
  toggleRow: {
    position: 'absolute', top: 8, left: 8, flexDirection: 'row',
    backgroundColor: 'rgba(6,11,20,0.9)', borderRadius: 4,
    borderWidth: 1, borderColor: COLORS.panelborder, zIndex: 10, padding: 2, gap: 2,
  },
  toggleBtn: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 3 },
  toggleBtnActive: { backgroundColor: COLORS.accent },
  toggleText: { color: COLORS.textmuted, fontSize: 9, fontWeight: 'bold', fontFamily: 'monospace' },
  noData: { position: 'absolute', bottom: '40%', alignSelf: 'center' },
  noDataText: { color: COLORS.textmuted, fontSize: 10, fontFamily: 'monospace' },
  modeLabel: {
    position: 'absolute', bottom: 8, left: 8, color: COLORS.safe,
    fontSize: 9, fontFamily: 'monospace', backgroundColor: 'rgba(6,11,20,0.8)',
    paddingHorizontal: 5, paddingVertical: 2, borderRadius: 3,
  },
});
