# SMART PANDAL — Safety & Crowd Monitoring System

**Tagline:** *Safe Pandal. Happy Devotees.*

An ESP32-based IoT safety, crowd analytics, environmental hazard detection, and automated gate/lighting control system built for crowded festival pandals.

---

## 1. Project Structure

```text
Smart_pandel/
├── frontend/                              # React + Vite + Chart.js Control-Room Dashboard
│   ├── .env.example                       # Template for Firebase credentials
│   ├── package.json
│   └── src/
│       ├── components/                    # TopBar, Sidebar, Charts, PandalVisual, DemoControlBar, EmergencyBanner
│       ├── demo/                          # DEMO MODE simulation engine & 8 scenario triggers
│       ├── firebase/                      # Firebase config & Realtime Database listeners
│       ├── pages/                         # All 7 dashboard pages (Overview, Analytics, Fire/Env, Gates, Lighting, Alerts, Settings)
│       ├── styles/                        # Dark navy control-room responsive CSS
│       └── utils/                         # Crowd calculations, safety priority rules, alerts & Vitest unit tests
├── esp32/
│   ├── smart_pandal_firmware/
│   │   ├── smart_pandal_firmware.ino      # Autonomous ESP32 safety + Firebase sync firmware
│   │   └── config.h                       # Configurable GPIO pins, credentials & thresholds
│   └── WIRING_AND_CALIBRATION.md          # Voltage dividers (5V->3.3V), calibration & bench testing
├── firebase/
│   ├── database.rules.json                # Authenticated Firebase Realtime Database security rules
│   └── sample-database.json               # Reference JSON structure for /pandal/*
└── README.md
```

---

## 2. Quick Start (Local Development in DEMO MODE)

You can run the full dashboard immediately without Firebase credentials or ESP32 hardware using **DEMO MODE**:

```bash
cd frontend
npm install
npm run dev
```

Open the printed local URL (typically `http://localhost:5173`) in your browser.

### Run Automated Unit Tests & Build Check

```bash
cd frontend
npm test
npm run build
```

---

## 3. Dashboard Pages & Safety Logic

1. **Overview Dashboard:** System online/offline status, ESP32 Wi-Fi status, live crowd occupancy & semi-circular density gauge (Green `<60%`, Yellow `60%–85%`, Red `>85%`), Gate 1 & 2 status, 2×2 environment overview, live Pandal visual, Crowd Trend Chart, Lighting status, Emergency Evacuation control card, and Recent Alerts.
2. **Crowd Analytics:** Current occupancy, total entries/exits, entry & exit graphs, crowd-density history, hourly statistics, peak crowd time, entry surge detection, and **Time to Full** (`(Max Capacity - Current Occupancy) / Net Entry Rate`, displayed only when rate > 0, otherwise `"Not increasing"`).
3. **Fire & Environment Monitoring:** Individual cards for **MQ-135** (Air Quality), **MQ-2** (Smoke/Gas), **Flame Sensor**, and **DHT11** (Temperature & Humidity) with Normal/Warning/Danger states and indicative prototype reading disclaimers.
4. **Gate Control:** Separate Gate 1 & Gate 2 status (`OPEN`/`CLOSED`), IR directional tracking (`A -> B = ENTRY`, `B -> A = EXIT`), activity history, and **DEMO-only** manual test buttons (disabled in LIVE MODE).
5. **Lighting Control:** LDR ambient light status, Day/Night indicator, automatic MOSFET lighting status, and WS2812B LED strip state.
6. **Alerts & Incident History:** Alert categories (`Information`, `Warning`, `Critical`, `Emergency`), severity/date/search filters, and acknowledgement controls.
7. **Settings:** Configurable pandal capacity (default `600`), density thresholds (`60%` / `85%`), temperature/gas thresholds, and buzzer/alert preferences.

### Safety Priority Rules
- **Crowd Danger (`> 85%`):** Entry Gate 1 closes automatically to halt new entries, Exit Gate 2 remains `OPEN`, buzzer activates, and danger alert is logged.
- **Emergency Evacuation (Fire / Critical Gas / Critical Temp / Manual Override):** **Highest priority.** Overrides crowd control, forces **ALL gates OPEN**, flashes red `EVACUATE`, activates buzzer/strobe, and logs the incident. Runs **locally on the ESP32** even without Wi-Fi.

---

## 4. Firebase Credentials & Configuration Required for LIVE MODE

To switch from **DEMO MODE** to **LIVE MODE**, create a Firebase project in the [Firebase Console](https://console.firebase.google.com/) and enable **Realtime Database** and **Authentication (Email/Password)**.

### A. Credentials to Supply in `frontend/.env`
Copy `frontend/.env.example` to `frontend/.env` and fill in these exact variables from **Firebase Console → Project Settings → Your Apps (Web App)**:

| Environment Variable | Where to Find It |
|---|---|
| `VITE_FIREBASE_API_KEY` | Firebase Web App `apiKey` |
| `VITE_FIREBASE_AUTH_DOMAIN` | `<project-id>.firebaseapp.com` |
| `VITE_FIREBASE_DATABASE_URL` | Realtime Database URL (`https://<project-id>-default-rtdb.firebaseio.com`) |
| `VITE_FIREBASE_PROJECT_ID` | Firebase `projectId` |
| `VITE_FIREBASE_STORAGE_BUCKET` | `<project-id>.appspot.com` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase `messagingSenderId` |
| `VITE_FIREBASE_APP_ID` | Firebase `appId` |

### B. Secure Database Rules (Never Use Public Rules)
Deploy `firebase/database.rules.json` in the Firebase Realtime Database **Rules** tab. These rules require `auth != null` and validate numeric counts and required child keys under `/pandal/*`:
- `/pandal/current`
- `/pandal/crowd`
- `/pandal/environment`
- `/pandal/gates`
- `/pandal/lighting`
- `/pandal/alerts`
- `/pandal/settings`

> Create a dedicated email/password user in **Firebase Console → Authentication** for your ESP32 device, and (if enabling authenticated web operator login) configure Firebase Auth on your web client.

---

## 5. Connecting Real ESP32 Hardware

1. Open `esp32/smart_pandal_firmware/smart_pandal_firmware.ino` in **Arduino IDE**.
2. Install required libraries via Library Manager:
   - `ESP32Servo`
   - `DHT sensor library` + `Adafruit Unified Sensor`
   - `Adafruit NeoPixel`
   - `Adafruit SSD1306` + `Adafruit GFX Library`
   - `Firebase Arduino Client Library for ESP8266 and ESP32` (by Mobizt)
3. Edit `esp32/smart_pandal_firmware/config.h` with your Wi-Fi SSID/password, Firebase API key, Database URL, device auth email/password, and custom GPIO pins.
4. **Follow `esp32/WIRING_AND_CALIBRATION.md`** strictly for `5V → 3.3V` voltage dividers on MQ-2/MQ-135 analog outputs and external 5V power for SG90 servos & WS2812B LEDs.
5. Upload to your ESP32, open Serial Monitor at `115200 baud`, verify Wi-Fi + Firebase sync, and then toggle the dashboard to **LIVE MODE**.

---

## 6. Current Verification Scope
- Frontend unit tests (`calculations.test.js`) and Vite production build (`npm run build`) have been verified locally.
- Interactive **DEMO MODE** covers all 7 pages and 8 simulation buttons locally.
- **LIVE MODE** Firebase integration and **ESP32 hardware firmware** require your own Firebase project credentials and physical ESP32 wiring to test end-to-end.
