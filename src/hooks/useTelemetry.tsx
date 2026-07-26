import React, {
  createContext, useContext, useState, useEffect, useRef, useCallback,
} from 'react';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  connectWebSocket, disconnectWebSocket,
  addTelemetryListener, addStatusListener,
} from '../api/websocket';
import {
  getDroneData, getBleDetections, getLoraPackets, getSpectrum, postDemoCenter,
} from '../api/http';
import { getDistanceMeters, getBearingDeg } from '../utils/geo';

export type Threat = {
  id: string;
  severity: 1 | 2 | 4;
  cls: string;
  confidence: number;
  frequency: string;
  rssi: number;
  lat: number;
  lng: number;
  bearing: number;
  distance: number;
  alt?: number;
  speed?: number;
  dir?: number;
  type: 'odid' | 'lora' | 'ble';
  ai?: any;
  is_estimated?: boolean;
  uncertainty?: number;
};

export type TelemetryMode = 'real' | 'demo';

export type LogEntry = { id: number; time: string; msg: string; cat: string };

type TelemetryContextValue = {
  telemetryMode: TelemetryMode;
  setTelemetryMode: (mode: TelemetryMode) => void;
  connStatus: 'connected' | 'disconnected' | 'hardware_offline';
  threats: Threat[];
  spectrumData: number[];
  userLocation: [number, number];
  geofenceRadius: number;
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
  targetState: Record<string, 'whitelist' | 'blacklist'>;
  setTargetState: (id: string, state: 'whitelist' | 'blacklist') => void;
  logs: LogEntry[];
  addLog: (msg: string, cat?: string) => void;
  clearLogs: () => void;
  rawDrones: Record<string, any>;
  bleDevices: any[];
  loraPackets: any[];
};

const TelemetryContext = createContext<TelemetryContextValue>({} as any);

export function TelemetryProvider({ children }: { children: any }) {
  const [telemetryMode, setTelemetryModeRaw] = useState<TelemetryMode>('demo');
  const [connStatus, setConnStatus] = useState<'connected' | 'disconnected' | 'hardware_offline'>('connected');
  const [rawDrones, setRawDrones] = useState<Record<string, any>>({});
  const [bleDevices, setBleDevices] = useState<any[]>([]);
  const [loraPackets, setLoraPackets] = useState<any[]>([]);
  const [spectrumData, setSpectrumData] = useState<number[]>([]);
  const [userLocation, setUserLocation] = useState<[number, number]>([30.9870, 31.2062]);
  const [geofenceRadius] = useState(500);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [targetState, setTargetStateRaw] = useState<Record<string, 'whitelist' | 'blacklist'>>({});
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const demoTickRef = useRef(0);

  const setTelemetryMode = useCallback((mode: TelemetryMode) => {
    setTelemetryModeRaw(mode);
    AsyncStorage.setItem('telemetry_mode', mode).catch(() => {});
  }, []);

  // Load saved telemetry mode
  useEffect(() => {
    AsyncStorage.getItem('telemetry_mode').then((val) => {
      if (val === 'real' || val === 'demo') {
        setTelemetryModeRaw(val);
      }
    }).catch(() => {});
  }, []);

  const addLog = useCallback((msg: string, cat = 'SYS') => {
    const time = new Date().toLocaleTimeString();
    setLogs((prev) => [...prev.slice(-200), { id: Date.now() + Math.random(), time, msg, cat }]);
  }, []);

  const clearLogs = useCallback(() => setLogs([]), []);

  const setTargetState = useCallback((id: string, state: 'whitelist' | 'blacklist') => {
    setTargetStateRaw((prev) => {
      const next = { ...prev };
      if (next[id] === state) delete next[id];
      else next[id] = state;
      AsyncStorage.setItem('targetState', JSON.stringify(next));
      return next;
    });
  }, []);

  // Load persisted target state
  useEffect(() => {
    AsyncStorage.getItem('targetState').then((v) => {
      if (v) setTargetStateRaw(JSON.parse(v));
    });
  }, []);

  // Geolocation
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        const { latitude: lat, longitude: lon } = loc.coords;
        setUserLocation([lat, lon]);
        postDemoCenter(lat, lon).catch(() => {});
        addLog(`GPS: ${lat.toFixed(4)}° N, ${lon.toFixed(4)}° E`, 'SYS');
      }
    })();
  }, [addLog]);

  // WebSocket & HTTP polling for REAL mode
  useEffect(() => {
    if (telemetryMode !== 'real') return;

    connectWebSocket();
    const removeTelemetry = addTelemetryListener((data) => {
      if (data.drones) setRawDrones(data.drones);
      if (data.ble_devices) setBleDevices(data.ble_devices);
      if (data.lora_packets) setLoraPackets(data.lora_packets);
      if (data.spectrum) setSpectrumData(data.spectrum);
    });
    const removeStatus = addStatusListener(setConnStatus);

    const poll = async () => {
      try {
        const [d, b, l, s] = await Promise.all([
          getDroneData(), getBleDetections(), getLoraPackets(), getSpectrum(),
        ]);
        if (d?.drones) setRawDrones(d.drones);
        if (b?.devices) setBleDevices(b.devices);
        if (l?.packets) setLoraPackets(l.packets);
        if (s?.data) setSpectrumData(s.data);
        setConnStatus('connected');
      } catch (_) {
        setConnStatus('disconnected');
      }
    };
    poll();
    const interval = setInterval(poll, 2000);

    return () => {
      removeTelemetry();
      removeStatus();
      disconnectWebSocket();
      clearInterval(interval);
    };
  }, [telemetryMode]);

  // Demo telemetry simulator for DEMO mode
  useEffect(() => {
    if (telemetryMode !== 'demo') return;

    setConnStatus('connected');
    addLog('🎮 DEMO Telemetry Mode initialized', 'SYS');

    const updateDemoData = () => {
      demoTickRef.current += 1;
      const t = demoTickRef.current * 0.1;
      const [bLat, bLon] = userLocation;

      // Simulated ODID drones
      const djiLat = bLat + Math.sin(t * 0.4) * 0.0035;
      const djiLon = bLon + Math.cos(t * 0.4) * 0.0035;

      const demoDrones: Record<string, any> = {
        'DEMO-DJI-MAVIC3': {
          uas_id: 'DJI-M3E-88219',
          drone: {
            lat: djiLat,
            lon: djiLon,
            alt_geo: 85 + Math.sin(t) * 10,
            speed_h: 14.2,
            dir: ((t * 20) % 360),
          },
          ai_analysis: {
            ai_threat_class: 'Military Recon (High Risk)',
            predicted_points: {
              '10s': { lat: djiLat + Math.sin(t * 0.4 + 0.1) * 0.0005, lon: djiLon + Math.cos(t * 0.4 + 0.1) * 0.0005 },
              '30s': { lat: djiLat + Math.sin(t * 0.4 + 0.3) * 0.0015, lon: djiLon + Math.cos(t * 0.4 + 0.3) * 0.0015 },
              '60s': { lat: djiLat + Math.sin(t * 0.4 + 0.6) * 0.0030, lon: djiLon + Math.cos(t * 0.4 + 0.6) * 0.0030 },
            },
          },
        },
      };

      // Simulated LoRa telemetry drone
      const loraLat = bLat + Math.cos(t * 0.3) * 0.0055;
      const loraLon = bLon + Math.sin(t * 0.3) * 0.0055;
      const demoLora = [
        {
          lat: loraLat,
          lon: loraLon,
          rssi: -72,
          ai_analysis: {
            ai_threat_class: 'Custom LoRa Telemetry Drone',
          },
        },
      ];

      // Simulated BLE drone
      const bleLat = bLat + Math.sin(t * 0.5) * 0.0018;
      const bleLon = bLon + Math.cos(t * 0.5) * 0.0018;
      const demoBle = [
        {
          mac: 'A4:C1:38:91:00:DF',
          name: 'Skydio X2 Recon',
          brand: 'Skydio',
          lat: bleLat,
          lon: bleLon,
          rssi: -62,
          ai_analysis: {
            ai_threat_class: 'Autonomous Drone',
          },
        },
      ];

      // Dynamic spectrum wave simulation (64 FFT bins)
      const spec = Array.from({ length: 64 }, (_, i) => {
        const base = -95 + Math.random() * 8;
        const peak1 = 35 * Math.exp(-Math.pow((i - 20 - Math.sin(t) * 5), 2) / 6);
        const peak2 = 45 * Math.exp(-Math.pow((i - 45 - Math.cos(t) * 8), 2) / 8);
        return Math.round(base + peak1 + peak2);
      });

      setRawDrones(demoDrones);
      setLoraPackets(demoLora);
      setBleDevices(demoBle);
      setSpectrumData(spec);
    };

    updateDemoData();
    const interval = setInterval(updateDemoData, 1000);
    return () => clearInterval(interval);
  }, [telemetryMode, userLocation, addLog]);

  // Build unified threats list
  const [threats, setThreats] = useState<Threat[]>([]);
  useEffect(() => {
    const [uLat, uLng] = userLocation;
    const list: Threat[] = [];

    const computeSeverity = (id: string, dist: number): 1 | 2 | 4 => {
      const s = targetState[id];
      if (s === 'whitelist') return 4;
      if (s === 'blacklist') return 1;
      if (dist < geofenceRadius) return 1;
      return 2;
    };

    // ODID drones
    Object.entries(rawDrones).forEach(([id, d]: [string, any]) => {
      if (d?.drone?.lat != null && d?.drone?.lon != null) {
        const targetId = d.uas_id || id;
        const dist = getDistanceMeters(uLat, uLng, d.drone.lat, d.drone.lon);
        const bearing = getBearingDeg(uLat, uLng, d.drone.lat, d.drone.lon);
        const severity = computeSeverity(targetId, dist);
        list.push({
          id: targetId, severity, cls: targetId, confidence: 98,
          frequency: '2.4 GHz ODID',
          rssi: Math.round(Math.max(-95, Math.min(-45, -45 - dist / 12))),
          lat: d.drone.lat, lng: d.drone.lon, bearing, distance: dist,
          alt: d.drone.alt_geo, speed: d.drone.speed_h, dir: d.drone.dir,
          type: 'odid', ai: d.ai_analysis,
        });
      }
    });

    // LoRa packets
    loraPackets.forEach((lp: any, idx: number) => {
      if (lp?.lat != null && lp?.lon != null) {
        const id = `LORA-DRONE-${idx + 1}`;
        const dist = getDistanceMeters(uLat, uLng, lp.lat, lp.lon);
        const bearing = getBearingDeg(uLat, uLng, lp.lat, lp.lon);
        list.push({
          id, severity: computeSeverity(id, dist), cls: 'LoRa Telemetry Drone',
          confidence: 92, frequency: '868 MHz LoRa',
          rssi: lp.rssi || Math.round(Math.max(-105, Math.min(-55, -55 - dist / 10))),
          lat: lp.lat, lng: lp.lon, bearing, distance: dist,
          alt: 120, speed: 15, type: 'lora', is_estimated: true, uncertainty: 120,
          ai: lp.ai_analysis,
        });
      }
    });

    // BLE devices
    bleDevices.forEach((b: any) => {
      const id = b.mac || b.name || 'BLE-DEVICE';
      const bLat = b.lat || uLat + 0.001;
      const bLng = b.lon || uLng + 0.001;
      const dist = getDistanceMeters(uLat, uLng, bLat, bLng);
      const bearing = getBearingDeg(uLat, uLng, bLat, bLng);
      list.push({
        id, severity: computeSeverity(id, dist),
        cls: `${b.brand || 'BLE'} (${b.name || 'Drone'})`,
        confidence: 88, frequency: '2.4 GHz BLE',
        rssi: b.rssi || -60, lat: bLat, lng: bLng, bearing, distance: dist,
        alt: 50, speed: 5, type: 'ble', is_estimated: true, uncertainty: 45,
        ai: b.ai_analysis,
      });
    });

    setThreats(list);

    // Auto-select first
    if (list.length > 0 && (!selectedId || !list.find((t) => t.id === selectedId))) {
      setSelectedId(list[0].id);
    }
  }, [rawDrones, bleDevices, loraPackets, userLocation, targetState, geofenceRadius]);

  return (
    <TelemetryContext.Provider value={{
      telemetryMode, setTelemetryMode,
      connStatus, threats, spectrumData, userLocation, geofenceRadius,
      selectedId, setSelectedId, targetState, setTargetState,
      logs, addLog, clearLogs, rawDrones, bleDevices, loraPackets,
    }}>
      {children}
    </TelemetryContext.Provider>
  );
}

export function useTelemetry() {
  return useContext(TelemetryContext);
}
