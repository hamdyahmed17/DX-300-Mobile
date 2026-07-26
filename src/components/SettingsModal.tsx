import React, { useState } from 'react';
import {
  Modal, View, Text, StyleSheet, TouchableOpacity, TextInput,
  ScrollView, Alert, Switch,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { postSettings } from '../api/http';
import { getServerUrl, setServerUrl } from '../api/http';
import { useTelemetry } from '../hooks/useTelemetry';
import { COLORS } from '../utils/colors';

interface Props { visible: boolean; onClose: () => void; onToast?: (msg: string, type?: string) => void; }

type Tab = 'mode' | 'server' | 'wifi' | 'odid' | 'ble' | 'lora' | 'nrf24' | 'security' | 'about';

const TABS: { id: Tab; icon: string; label: string }[] = [
  { id: 'mode', icon: '🎮', label: 'Data Mode' },
  { id: 'server', icon: '🌐', label: 'Server' },
  { id: 'wifi', icon: '📶', label: 'Wi-Fi' },
  { id: 'odid', icon: '📡', label: 'OpenDroneID' },
  { id: 'ble', icon: '📲', label: 'BLE' },
  { id: 'lora', icon: '🗼', label: 'LoRa' },
  { id: 'nrf24', icon: '🔲', label: 'nRF24' },
  { id: 'security', icon: '🛡', label: 'Security' },
  { id: 'about', icon: 'ℹ', label: 'About' },
];

export default function SettingsModal({ visible, onClose, onToast }: Props) {
  const { telemetryMode, setTelemetryMode } = useTelemetry();
  const [tab, setTab] = useState<Tab>('mode');
  const [serverUrl, setServerUrlState] = useState('http://192.168.1.100:8000');
  const [wifiMode, setWifiMode] = useState('NONE');
  const [wifiSsid, setWifiSsid] = useState('');
  const [wifiPass, setWifiPass] = useState('');
  const [maxChan, setMaxChan] = useState('13');
  const [hopMs, setHopMs] = useState('200');
  const [bleScan, setBleScan] = useState('5');
  const [bleRssi, setBleRssi] = useState('-90');
  const [loraFreq, setLoraFreq] = useState('868000000');
  const [nrfCe, setNrfCe] = useState('22');
  const [nrfCsn, setNrfCsn] = useState('4');
  const [nrfPa, setNrfPa] = useState('3');
  const [geofence, setGeofence] = useState('500');

  // Load saved server URL on open
  React.useEffect(() => {
    if (!visible) return;
    getServerUrl().then(setServerUrlState);
  }, [visible]);

  const handleSave = async () => {
    try {
      await setServerUrl(serverUrl);
      const data = await postSettings({
        cmd: 'set_config', mode: wifiMode, ssid: wifiSsid, pass: wifiPass,
        MAX_CHAN: parseInt(maxChan), HOP_MS: parseInt(hopMs),
        BLE_SCAN_SEC: parseInt(bleScan), BLE_MIN_RSSI: parseInt(bleRssi),
        LORA_FREQ: parseInt(loraFreq),
        NRF24_CE: parseInt(nrfCe), NRF24_CSN: parseInt(nrfCsn), NRF24_PA: parseInt(nrfPa),
      });
      await AsyncStorage.setItem('geofenceRadius', geofence);
      if (onToast) onToast('Settings saved. ESP32 restarting...', 'success');
      onClose();
    } catch (err) {
      if (onToast) onToast('Failed to save settings', 'error');
    }
  };

  const renderTabContent = () => {
    switch (tab) {
      case 'mode':
        return (
          <View style={styles.tabContent}>
            <Text style={styles.label}>Telemetry Data Source Mode</Text>
            {[
              { id: 'demo', title: '🎮 Demo / Simulation Mode', desc: 'Simulates live tactical drone telemetry, moving map markers, RF spectrum, and ODID data on device.' },
              { id: 'real', title: '🟢 Real Hardware Mode', desc: 'Connects to live physical ESP32 sensor hardware and Python backend server via WebSocket / REST API.' }
            ].map((m) => (
              <TouchableOpacity
                key={m.id}
                onPress={() => setTelemetryMode(m.id as any)}
                style={[styles.radioItem, telemetryMode === m.id && styles.radioItemActive]}
              >
                <View style={[styles.radioCircle, telemetryMode === m.id && { borderColor: COLORS.accent }]}>
                  {telemetryMode === m.id && <View style={styles.radioFill} />}
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.radioText, { fontWeight: 'bold' }]}>{m.title}</Text>
                  <Text style={styles.hint}>{m.desc}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        );
      case 'server':
        return (
          <View style={styles.tabContent}>
            <Text style={styles.label}>Backend Server URL</Text>
            <TextInput
              style={styles.input}
              value={serverUrl}
              onChangeText={setServerUrlState}
              placeholder="http://192.168.1.100:8000"
              placeholderTextColor={COLORS.textmuted}
              autoCapitalize="none"
              keyboardType="url"
            />
            <Text style={styles.hint}>
              Enter the IP address and port of the DX-300 Python backend.{'\n'}
              Example: http://192.168.1.100:8000{'\n'}
              For USB ADB: http://localhost:8000
            </Text>
          </View>
        );
      case 'wifi':
        return (
          <View style={styles.tabContent}>
            <Text style={styles.label}>Wi-Fi Operational Mode</Text>
            {['NONE', 'STA', 'AP'].map((m) => (
              <TouchableOpacity key={m} onPress={() => setWifiMode(m)}
                style={[styles.radioItem, wifiMode === m && styles.radioItemActive]}>
                <View style={[styles.radioCircle, wifiMode === m && { borderColor: COLORS.accent }]}>
                  {wifiMode === m && <View style={styles.radioFill} />}
                </View>
                <Text style={styles.radioText}>
                  {m === 'NONE' ? 'Promiscuous Sniffer (No Wi-Fi)' : m === 'STA' ? 'Wi-Fi Client (Connect to AP)' : 'Access Point (Host Hotspot)'}
                </Text>
              </TouchableOpacity>
            ))}
            {wifiMode !== 'NONE' && (
              <>
                <Text style={[styles.label, { marginTop: 12 }]}>SSID</Text>
                <TextInput style={styles.input} value={wifiSsid} onChangeText={setWifiSsid} placeholderTextColor={COLORS.textmuted} placeholder="Network name" />
                <Text style={styles.label}>Password</Text>
                <TextInput style={styles.input} value={wifiPass} onChangeText={setWifiPass} placeholderTextColor={COLORS.textmuted} placeholder="Password" secureTextEntry />
              </>
            )}
          </View>
        );
      case 'odid':
        return (
          <View style={styles.tabContent}>
            <Text style={styles.label}>Max ODID Channel (1-13)</Text>
            <TextInput style={styles.input} value={maxChan} onChangeText={setMaxChan} keyboardType="number-pad" placeholderTextColor={COLORS.textmuted} />
            <Text style={styles.label}>Channel Hop Interval (ms)</Text>
            <TextInput style={styles.input} value={hopMs} onChangeText={setHopMs} keyboardType="number-pad" placeholderTextColor={COLORS.textmuted} />
          </View>
        );
      case 'ble':
        return (
          <View style={styles.tabContent}>
            <Text style={styles.label}>BLE Scan Window (sec)</Text>
            <TextInput style={styles.input} value={bleScan} onChangeText={setBleScan} keyboardType="number-pad" placeholderTextColor={COLORS.textmuted} />
            <Text style={styles.label}>BLE Minimum RSSI (dBm)</Text>
            <TextInput style={styles.input} value={bleRssi} onChangeText={setBleRssi} keyboardType="numbers-and-punctuation" placeholderTextColor={COLORS.textmuted} />
          </View>
        );
      case 'lora':
        return (
          <View style={styles.tabContent}>
            <Text style={styles.label}>LoRa Frequency (Hz)</Text>
            <TextInput style={styles.input} value={loraFreq} onChangeText={setLoraFreq} keyboardType="number-pad" placeholderTextColor={COLORS.textmuted} />
          </View>
        );
      case 'nrf24':
        return (
          <View style={styles.tabContent}>
            <Text style={styles.label}>CE Pin</Text>
            <TextInput style={styles.input} value={nrfCe} onChangeText={setNrfCe} keyboardType="number-pad" placeholderTextColor={COLORS.textmuted} />
            <Text style={styles.label}>CSN Pin</Text>
            <TextInput style={styles.input} value={nrfCsn} onChangeText={setNrfCsn} keyboardType="number-pad" placeholderTextColor={COLORS.textmuted} />
          </View>
        );
      case 'security':
        return (
          <View style={styles.tabContent}>
            <Text style={styles.label}>Geofence Radius (meters)</Text>
            <TextInput style={styles.input} value={geofence} onChangeText={setGeofence} keyboardType="number-pad" placeholderTextColor={COLORS.textmuted} />
          </View>
        );
      case 'about':
        return (
          <View style={styles.tabContent}>
            <Text style={styles.aboutTitle}>DX-300 Counter-UAS Sensor</Text>
            <Text style={styles.aboutSub}>Integrated OpenDroneID + BLE + LoRa + nRF24 Sniffer</Text>
            <Text style={styles.aboutSub}>Mobile App v1.0.0</Text>
            <Text style={styles.aboutSub}>MTC ITC Egypt Edition</Text>
          </View>
        );
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>⚙ ESP32 Hardware Configuration</Text>
          <TouchableOpacity onPress={onClose}><Text style={styles.closeText}>✕</Text></TouchableOpacity>
        </View>

        <View style={styles.body}>
          {/* Tab sidebar */}
          <ScrollView style={styles.sidebar} showsVerticalScrollIndicator={false}>
            {TABS.map((t) => (
              <TouchableOpacity key={t.id} onPress={() => setTab(t.id)}
                style={[styles.sideItem, tab === t.id && styles.sideItemActive]}>
                <Text style={styles.sideIcon}>{t.icon}</Text>
                <Text style={[styles.sideLabel, tab === t.id && { color: COLORS.textwhite }]}>{t.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Tab content */}
          <ScrollView style={styles.content} contentContainerStyle={{ padding: 16 }}>
            {renderTabContent()}
          </ScrollView>
        </View>

        <View style={styles.footer}>
          <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
            <Text style={styles.saveText}>Save & Restart</Text>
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
  body: { flex: 1, flexDirection: 'row' },
  sidebar: { width: 100, backgroundColor: COLORS.panelheader, borderRightWidth: 1, borderRightColor: COLORS.panelborder },
  sideItem: { padding: 10, flexDirection: 'row', alignItems: 'center', gap: 4 },
  sideItemActive: { backgroundColor: COLORS.accent },
  sideIcon: { fontSize: 12 },
  sideLabel: { color: COLORS.textmuted, fontSize: 10, fontFamily: 'monospace', fontWeight: '600', flex: 1 },
  content: { flex: 1 },
  tabContent: { gap: 10 },
  label: { color: COLORS.textbody, fontWeight: '600', fontSize: 12, marginBottom: 2 },
  input: { backgroundColor: COLORS.appbg, borderWidth: 1, borderColor: COLORS.panelborder, borderRadius: 4, paddingHorizontal: 12, paddingVertical: 8, color: COLORS.textwhite, fontSize: 13, fontFamily: 'monospace' },
  hint: { color: COLORS.textmuted, fontSize: 11, fontFamily: 'monospace', lineHeight: 16 },
  radioItem: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 4, borderWidth: 1, borderColor: COLORS.panelborder },
  radioItemActive: { borderColor: COLORS.accent, backgroundColor: 'rgba(59,130,246,0.08)' },
  radioCircle: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: COLORS.textmuted, alignItems: 'center', justifyContent: 'center' },
  radioFill: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.accent },
  radioText: { color: COLORS.textbody, fontSize: 12, flex: 1 },
  aboutTitle: { color: COLORS.textwhite, fontWeight: 'bold', fontSize: 15, marginBottom: 6 },
  aboutSub: { color: COLORS.textmuted, fontSize: 12, fontFamily: 'monospace', marginBottom: 4 },
  footer: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, padding: 14, backgroundColor: COLORS.panelheader, borderTopWidth: 1, borderTopColor: COLORS.panelborder },
  cancelBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 4, borderWidth: 1, borderColor: COLORS.panelborder, backgroundColor: 'rgba(30,41,59,1)' },
  cancelText: { color: COLORS.textbody, fontWeight: '600', fontSize: 12 },
  saveBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 4, backgroundColor: COLORS.accent },
  saveText: { color: COLORS.textwhite, fontWeight: 'bold', fontSize: 12 },
});
