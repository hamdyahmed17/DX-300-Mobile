import { getServerUrl } from './http';

export type WSTelemetryPayload = {
  type: string;
  timestamp: string;
  serial_ok: boolean;
  drones: Record<string, any>;
  ble_devices: any[];
  lora_packets: any[];
  spectrum: number[];
};

type Listener = (data: WSTelemetryPayload) => void;
type StatusListener = (status: 'connected' | 'disconnected' | 'hardware_offline') => void;

let ws: WebSocket | null = null;
let listeners: Listener[] = [];
let statusListeners: StatusListener[] = [];
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let stopped = false;

function notifyStatus(s: 'connected' | 'disconnected' | 'hardware_offline') {
  statusListeners.forEach((fn) => fn(s));
}

export async function connectWebSocket() {
  if (ws && ws.readyState === WebSocket.OPEN) return;
  stopped = false;

  const base = await getServerUrl();
  const wsUrl = base.replace(/^http/, 'ws') + '/ws/telemetry';

  try {
    ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      notifyStatus('connected');
      if (reconnectTimer) clearTimeout(reconnectTimer);
    };

    ws.onmessage = (event) => {
      try {
        const data: WSTelemetryPayload = JSON.parse(event.data);
        if (data.serial_ok === false) {
          notifyStatus('hardware_offline');
        } else {
          notifyStatus('connected');
        }
        listeners.forEach((fn) => fn(data));
      } catch (_) {}
    };

    ws.onerror = () => notifyStatus('disconnected');

    ws.onclose = () => {
      notifyStatus('disconnected');
      if (!stopped) {
        reconnectTimer = setTimeout(() => connectWebSocket(), 3000);
      }
    };
  } catch (_) {
    notifyStatus('disconnected');
    if (!stopped) {
      reconnectTimer = setTimeout(() => connectWebSocket(), 3000);
    }
  }
}

export function disconnectWebSocket() {
  stopped = true;
  if (reconnectTimer) clearTimeout(reconnectTimer);
  if (ws) {
    ws.close();
    ws = null;
  }
}

export function addTelemetryListener(fn: Listener): () => void {
  listeners.push(fn);
  return () => { listeners = listeners.filter((l) => l !== fn); };
}

export function addStatusListener(fn: StatusListener): () => void {
  statusListeners.push(fn);
  return () => { statusListeners = statusListeners.filter((l) => l !== fn); };
}
