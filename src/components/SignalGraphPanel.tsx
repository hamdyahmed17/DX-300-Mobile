import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Canvas, Path, Skia, Line, Group } from '@shopify/react-native-skia';
import { useTelemetry } from '../hooks/useTelemetry';
import { COLORS } from '../utils/colors';

interface Props { width: number; height: number; }

export default function SignalGraphPanel({ width, height }: Props) {
  const { threats, selectedId } = useTelemetry();
  const phaseRef = useRef(0);

  const target = threats.find((t) => t.id === selectedId) || threats[0] || null;
  const targetRssi = target ? target.rssi : -95;
  const targetName = target ? target.cls : 'NO TARGET LOCKED';
  const isLora = target && (target.type === 'lora' || target.frequency?.includes('868'));
  const isBle = target && target.type === 'ble';

  const colorTheme = isLora ? COLORS.purple : isBle ? COLORS.warning : COLORS.highlight;

  const padL = 40, padB = 20, padT = 30, padR = 10;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  phaseRef.current += 0.05;
  const phase = phaseRef.current;

  const noiseFloorDbm = Math.min(-96, targetRssi - 18);
  const actualApexDbm = targetRssi;

  const dbmToY = (dbm: number) => {
    const clamped = Math.max(-120, Math.min(0, dbm));
    const norm = Math.abs(clamped) / 120.0;
    return padT + norm * plotH;
  };

  // Build signal path
  const sigPath = Skia.Path.Make();
  let first = true;
  for (let i = 0; i < plotW; i++) {
    const x = padL + i;
    const centerX = plotW * 0.5;
    const dist = Math.abs(i - centerX);
    const peakHeight = actualApexDbm - noiseFloorDbm;

    let dbm = noiseFloorDbm + (Math.sin(i * 0.15 + phase) * 1.8);

    if (target) {
      if (isLora) {
        if (dist < 18) dbm += peakHeight * Math.exp(-(dist * dist) / 40);
      } else if (isBle) {
        const s1 = Math.abs(i - (centerX - 60));
        const s2 = dist;
        const s3 = Math.abs(i - (centerX + 60));
        if (s1 < 12) dbm += (peakHeight * 0.75) * Math.exp(-(s1 * s1) / 20);
        if (s2 < 12) dbm += peakHeight * Math.exp(-(s2 * s2) / 20);
        if (s3 < 12) dbm += (peakHeight * 0.85) * Math.exp(-(s3 * s3) / 20);
      } else {
        if (dist < 32) dbm += peakHeight * Math.pow(Math.cos((dist / 32) * (Math.PI / 2)), 0.6);
      }
    }

    const y = dbmToY(dbm);
    if (first) { sigPath.moveTo(x, y); first = false; }
    else sigPath.lineTo(x, y);
  }

  // Fill path (close to bottom)
  const fillPath = sigPath.copy();
  fillPath.lineTo(padL + plotW - 1, padT + plotH);
  fillPath.lineTo(padL, padT + plotH);
  fillPath.close();

  // Grid
  const gridLines = [0, 1, 2, 3, 4, 5].map((i) => ({
    y: padT + (plotH * i) / 5,
    label: `${-(i * 24)}`,
  }));

  // Apex marker
  const actualPeakY = dbmToY(actualApexDbm);
  const centerPx = padL + plotW * 0.5;

  const apexPath = Skia.Path.Make();
  apexPath.addCircle(centerPx, actualPeakY, 4.5);

  const thresholdLine = Skia.Path.Make();
  thresholdLine.moveTo(padL, actualPeakY);
  thresholdLine.lineTo(width - padR, actualPeakY);

  return (
    <View style={[styles.container, { width, height }]}>
      <Canvas style={{ flex: 1 }}>
        {/* Grid lines */}
        {gridLines.map(({ y, label }, i) => {
          const gp = Skia.Path.Make();
          gp.moveTo(padL, y); gp.lineTo(width - padR, y);
          const gPaint = Skia.Paint();
          gPaint.setColor(Skia.Color('rgba(26,54,93,0.6)'));
          gPaint.setStyle(1); gPaint.setStrokeWidth(1);
          return <Path key={i} path={gp} paint={gPaint} color="transparent" style="stroke" strokeWidth={1} />;
        })}

        {/* Fill under waveform */}
        {target && (() => {
          const fp = Skia.Paint();
          const grad = Skia.Shader.MakeLinearGradient(
            { x: 0, y: padT }, { x: 0, y: padT + plotH },
            [Skia.Color(`${colorTheme}70`), Skia.Color(`${colorTheme}20`), Skia.Color(`${colorTheme}05`)],
            [0, 0.6, 1], 0
          );
          if (grad) fp.setShader(grad);
          return <Path path={fillPath} paint={fp} />;
        })()}

        {/* Signal waveform line */}
        {(() => {
          const lp = Skia.Paint();
          lp.setColor(Skia.Color(colorTheme));
          lp.setStyle(1); lp.setStrokeWidth(2);
          return <Path path={sigPath} paint={lp} color="transparent" style="stroke" strokeWidth={2} />;
        })()}

        {/* Threshold line */}
        {target && (() => {
          const tp = Skia.Paint();
          tp.setColor(Skia.Color(colorTheme));
          tp.setStyle(1); tp.setStrokeWidth(1);
          return <Path path={thresholdLine} paint={tp} color="transparent" style="stroke" strokeWidth={1} />;
        })()}

        {/* Apex dot */}
        {target && <Path path={apexPath} color={colorTheme} />}
      </Canvas>

      {/* Y-axis labels */}
      {gridLines.map(({ y, label }, i) => (
        <Text key={i} style={[styles.yLabel, { top: y - 6 }]}>{label}</Text>
      ))}

      {/* Header HUD */}
      <View style={styles.hudBox}>
        <Text style={[styles.hudName, { color: colorTheme }]}>{targetName.slice(0, 18)}</Text>
        <Text style={styles.hudRssi}>{targetRssi} dBm</Text>
      </View>

      <Text style={styles.title}>Target Signal Profile</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: COLORS.appbg, position: 'relative' },
  yLabel: { position: 'absolute', left: 2, color: COLORS.textmuted, fontSize: 8, fontFamily: 'monospace' },
  hudBox: {
    position: 'absolute', top: 4, left: 44, flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: 'rgba(6,11,20,0.92)', paddingHorizontal: 6, paddingVertical: 2,
    borderRadius: 3, borderWidth: 1, borderColor: COLORS.panelborder,
  },
  hudName: { fontSize: 9, fontWeight: 'bold', fontFamily: 'monospace' },
  hudRssi: { color: COLORS.safe, fontSize: 10, fontWeight: 'bold', fontFamily: 'monospace' },
  title: {
    position: 'absolute', bottom: 4, left: 44,
    color: COLORS.textmuted, fontSize: 9, fontFamily: 'monospace',
  },
});
