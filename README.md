# DX-300 Mobile — Counter-UAS Tactical App

A real, installable React Native (Expo) mobile app that mirrors the full Widow-Maker / DX-300 desktop Counter-UAS system.

## Features

- 📡 **360° Radar Panel** — real-time threat sweep with Kalman-filtered targets
- 🗺️ **Geographical Map** — dark tactical map with drone markers, geofence rings, trajectory prediction vectors
- 🛡️ **Threat Registry** — live AI threat classification, whitelist/blacklist, KML/GPX/CSV export
- 〰️ **RF Spectrum** — spatial density heatmap / waterfall mode
- 📶 **Signal Graph** — per-target RF waveform with fill gradient
- 🦊 **Fox Hunt Overlay** — RSSI proximity widget with segment bars, sparkline, audio beeper
- ⚙️ **Settings** — ESP32 config (WiFi, ODID, BLE, LoRa, nRF24) + **server IP configuration**
- 📋 **System Log** — filterable real-time telemetry event log
- ⏪ **Flight Replay** — animated playback of historical drone tracks on live map

---

## Architecture

```
[DX-300 Mobile App (Android/iOS)]
          ↕ WebSocket + REST (HTTP over WiFi)
[Widow-Maker Python FastAPI Backend — UNCHANGED]
          ↕ USB Serial
[ESP32 Sensor Hardware]
```

The Python backend requires **zero changes**. The mobile app is a network client.

---

## Build with GitHub Actions (Recommended — No Local Install)

### Option 1: Local Gradle Build (No Expo Account)
1. Push this repo to GitHub
2. Go to **Actions** tab → **Build DX-300 Android APK**
3. Click **Run workflow** → select `preview`
4. Wait ~15 minutes — download the APK from the **Artifacts** section
5. Transfer APK to your Android device and install (enable "Install from unknown sources")

### Option 2: EAS Cloud Build (Expo Account)
1. Create a free account at [expo.dev](https://expo.dev)
2. Get your token: `npx eas-cli whoami` after `npx eas login`
3. Add `EXPO_TOKEN` as a GitHub repository secret:
   - Settings → Secrets & Variables → Actions → New secret
4. Push to `main` branch — the workflow triggers automatically
5. Track build at [expo.dev/builds](https://expo.dev/builds) and download APK

---

## Connect to Backend

1. Start the backend: `cd Widow-Maker/backend && python app.py --demo`
2. Open the mobile app → go to **Radar** tab → tap ⚙️ Settings
3. Go to **Server** tab → enter `http://<your-pc-ip>:8000`
   - Find your PC IP with `ip addr` or `hostname -I`
   - Example: `http://192.168.1.50:8000`
4. Tap **Save & Restart**

### USB Connection (same phone as server)
```bash
# Enable ADB port forwarding on Android
adb reverse tcp:8000 tcp:8000
# Then use http://localhost:8000 in Settings
```

---

## Project Structure

```
DX-300-mobile/
├── App.tsx                     # Root with bottom tab navigation
├── index.ts                    # Expo entry point
├── app.json                    # Expo config (bundle ID, permissions)
├── eas.json                    # EAS build profiles (APK output)
├── package.json                # Dependencies
├── src/
│   ├── api/
│   │   ├── http.ts             # REST API + server URL config
│   │   └── websocket.ts        # WebSocket telemetry client
│   ├── hooks/
│   │   └── useTelemetry.ts     # Global telemetry + threat context
│   ├── utils/
│   │   ├── colors.ts           # Tactical color palette
│   │   └── geo.ts              # Haversine distance + bearing
│   ├── components/
│   │   ├── RadarPanel.tsx      # Skia 360° radar canvas
│   │   ├── SpectrumPanel.tsx   # Skia heatmap/waterfall
│   │   ├── MapPanel.tsx        # react-native-maps tactical map
│   │   ├── ThreatListPanel.tsx # FlatList threat registry
│   │   ├── SignalGraphPanel.tsx # Skia RF waveform graph
│   │   ├── FoxHuntOverlay.tsx  # RSSI proximity widget
│   │   ├── SystemLogModal.tsx  # Log console
│   │   ├── ReplayModal.tsx     # Flight replay
│   │   └── SettingsModal.tsx   # ESP32 + server config
│   └── screens/
│       ├── RadarScreen.tsx
│       ├── MapScreen.tsx
│       ├── ThreatListScreen.tsx
│       ├── SpectrumScreen.tsx
│       └── SignalScreen.tsx
└── .github/workflows/
    └── build-dx300-apk.yml     # GitHub Actions APK build
```

---

## Tech Stack

| Component | Technology |
|---|---|
| Framework | Expo SDK 53 / React Native 0.76 |
| Canvas Panels | @shopify/react-native-skia |
| Map | react-native-maps (Google Maps) |
| Navigation | React Navigation v7 (Bottom Tabs) |
| Storage | @react-native-async-storage/async-storage |
| Location | expo-location |
| Audio (beeper) | expo-av |
| Build | EAS Build / Gradle |
| CI/CD | GitHub Actions |

---

## License
MIT — MTC ITC Egypt / IRIS Project
