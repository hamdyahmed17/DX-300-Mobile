import AsyncStorage from '@react-native-async-storage/async-storage';

const DEFAULT_SERVER = 'http://192.168.1.100:8000';

export async function getServerUrl(): Promise<string> {
  const stored = await AsyncStorage.getItem('serverUrl');
  return stored || DEFAULT_SERVER;
}

export async function setServerUrl(url: string): Promise<void> {
  await AsyncStorage.setItem('serverUrl', url);
}

export async function apiFetch(path: string): Promise<any> {
  const base = await getServerUrl();
  const res = await fetch(`${base}${path}`, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function apiPost(path: string, body: any): Promise<any> {
  const base = await getServerUrl();
  const res = await fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(5000),
  });
  return res.json();
}

export async function getApiStatus(): Promise<any> {
  return apiFetch('/api/status');
}

export async function getDroneData(): Promise<any> {
  return apiFetch('/api/drone_data');
}

export async function getBleDetections(): Promise<any> {
  return apiFetch('/api/ble_detections');
}

export async function getLoraPackets(): Promise<any> {
  return apiFetch('/api/lora_packets');
}

export async function getSpectrum(): Promise<any> {
  return apiFetch('/api/spectrum');
}

export async function getHistory(uasId?: string): Promise<any> {
  const q = uasId ? `?uas_id=${encodeURIComponent(uasId)}` : '';
  return apiFetch(`/api/history${q}`);
}

export async function getHistoricalDrones(): Promise<any> {
  return apiFetch('/api/history/drones');
}

export async function postDemoCenter(lat: number, lon: number): Promise<any> {
  return apiPost('/api/demo/center', { lat, lon });
}

export async function postSettings(cfg: any): Promise<any> {
  return apiPost('/api/settings', cfg);
}

export async function postAlert(message: string): Promise<any> {
  return apiPost('/api/alert', { message });
}
