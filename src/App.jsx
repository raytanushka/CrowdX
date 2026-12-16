import React, { useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  calculateOccupancy,
  evaluateSafetyState,
  isDeviceStale,
} from './utils/calculations';
import {
  createInitialDemoState,
  tickDemoState,
  applyDemoScenario,
} from './demo/demoEngine';
import { isFirebaseConfigured } from './firebase/config';
import {
  subscribeToPandalDatabase,
  saveLiveSettings,
  acknowledgeLiveAlert,
} from './firebase/databaseService';
import { TopBar } from './components/TopBar';
import { Sidebar } from './components/Sidebar';
import { EmergencyBanner } from './components/EmergencyBanner';
import { DemoControlBar } from './components/DemoControlBar';
import { OverviewPage } from './pages/OverviewPage';
import { CrowdAnalyticsPage } from './pages/CrowdAnalyticsPage';
import { FireEnvironmentPage } from './pages/FireEnvironmentPage';
import { GateControlPage } from './pages/GateControlPage';
import { LightingControlPage } from './pages/LightingControlPage';
import { AlertsPage } from './pages/AlertsPage';
import { SettingsPage } from './pages/SettingsPage';
import { useArduinoSerial } from './hooks/useArduinoSerial';
import { ArduinoSensorPanel } from './components/ArduinoSensorPanel';

const SETTINGS_STORAGE_KEY = 'smart_pandal_settings_v1';

function loadSavedSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    // Ignore storage parse error
  }
  return DEFAULT_SETTINGS;
}

function createEmptyLiveState() {
  return {
    mode: 'LIVE',
    lastUpdated: null,
    esp32Connected: false,
    crowd: {
      totalEntries: 0,
      totalExits: 0,
      rejectedEntries: 0,
      recentEntryRatePerMin: 0,
      recentExitRatePerMin: 0,
      recentNetEntryRatePerMin: 0,
      irSensors: { lastDirection: 'Waiting for ESP32...' },
    },
    environment: {
      temperature: 0,
      humidity: 0,
      mq2Value: 0,
      mq135Value: 0,
      flameDetected: false,
      sensorsConnected: {
        mq135: false,
        mq2: false,
        flame: false,
        dht11: false,
      },
    },
    lighting: {
      ldrValue: 0,
      isDark: false,
      autoLighting: true,
      lightsOn: false,
      ledStripStatus: 'Waiting for ESP32',
    },
    manualEvacuation: false,
    gateHistory: [],
    crowdHistory: [],
    hourlyStats: [],
    alerts: [],
  };
}

function mapFirebaseToAppState(snapshot, prevLive) {
  if (!snapshot) return createEmptyLiveState();
  const current = snapshot.current || {};
  const crowd = snapshot.crowd || {};
  const env = snapshot.environment || {};
  const gates = snapshot.gates || {};
  const lighting = snapshot.lighting || {};
  const alertsObj = snapshot.alerts || {};

  const alertsList = Object.entries(alertsObj)
    .map(([id, item]) => ({
      id,
      type: item.type || 'System Event',
      description: item.description || '',
      severity: item.severity || 'Information',
      timestamp: item.timestamp || Date.now(),
      dateStr: item.dateStr || new Date(item.timestamp || Date.now()).toISOString().slice(0, 10),
      timeStr:
        item.timeStr ||
        new Date(item.timestamp || Date.now()).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      acknowledged: Boolean(item.acknowledged),
    }))
    .sort((a, b) => b.timestamp - a.timestamp);

  const lastUpdated = current.lastUpdated || crowd.lastUpdated || Date.now();
  const occ = Number(crowd.occupancy ?? Math.max(0, (crowd.totalEntries || 0) - (crowd.totalExits || 0)));
  const point = {
    timestamp: lastUpdated,
    label: new Date(lastUpdated).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
    occupancy: occ,
    entries: Number(crowd.recentEntriesInterval || 0),
    exits: Number(crowd.recentExitsInterval || 0),
    density: Number(current.densityPercent || 0),
    temperature: Number(env.temperature || 0),
    mq2Value: Number(env.mq2Value || 0),
    mq135Value: Number(env.mq135Value || 0),
  };

  return {
    ...prevLive,
    mode: 'LIVE',
    lastUpdated,
    esp32Connected: Boolean(current.esp32Online ?? true),
    crowd: {
      totalEntries: Number(crowd.totalEntries || 0),
      totalExits: Number(crowd.totalExits || 0),
      rejectedEntries: Number(crowd.rejectedEntries || 0),
      recentEntryRatePerMin: Number(crowd.recentEntryRatePerMin || 0),
      recentExitRatePerMin: Number(crowd.recentExitRatePerMin || 0),
      recentNetEntryRatePerMin: Number(crowd.recentNetEntryRatePerMin || 0),
      irSensors: {
        lastDirection: crowd.lastDirection || 'Monitoring',
      },
    },
    environment: {
      temperature: Number(env.temperature || 0),
      humidity: Number(env.humidity || 0),
      mq2Value: Number(env.mq2Value || 0),
      mq135Value: Number(env.mq135Value || 0),
      flameDetected: Boolean(env.flameDetected),
      sensorsConnected: env.sensorsConnected || {
        mq135: true,
        mq2: true,
        flame: true,
        dht11: true,
      },
    },
    lighting: {
      ldrValue: Number(lighting.ldrValue || 0),
      isDark: Boolean(lighting.isDark),
      autoLighting: Boolean(lighting.autoLighting ?? true),
      lightsOn: Boolean(lighting.lightsOn),
      ledStripStatus: lighting.ledStripStatus || (lighting.lightsOn ? 'ON' : 'OFF'),
    },
    manualEvacuation: Boolean(current.emergencyEvacuation),
    gateHistory: Array.isArray(gates.history) ? gates.history : prevLive.gateHistory,
    crowdHistory: [...(prevLive.crowdHistory || []).slice(-19), point],
    hourlyStats: Array.isArray(crowd.hourlyStats) ? crowd.hourlyStats : prevLive.hourlyStats,
    alerts: alertsList,
  };
}

export default function App() {
  const [mode, setMode] = useState('DEMO');
  const [activePage, setActivePage] = useState('overview');
  const [settings, setSettings] = useState(loadSavedSettings);
  const [demoData, setDemoData] = useState(() => createInitialDemoState(loadSavedSettings()));
  const [liveData, setLiveData] = useState(createEmptyLiveState);
  const [firebaseError, setFirebaseError] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  const firebaseConfigured = isFirebaseConfigured();
  const arduino = useArduinoSerial();

  // Heartbeat clock for live staleness detection
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 2000);
    return () => clearInterval(timer);
  }, []);

  // DEMO MODE simulation loop
  useEffect(() => {
    if (mode !== 'DEMO') return undefined;
    const interval = setInterval(() => {
      setDemoData((prev) => tickDemoState(prev, settings));
    }, 2500);
    return () => clearInterval(interval);
  }, [mode, settings]);

  // LIVE MODE Firebase listener
  useEffect(() => {
    if (mode !== 'LIVE') {
      setFirebaseError('');
      return undefined;
    }

    const unsubscribe = subscribeToPandalDatabase({
      onData: (snapshot) => {
        setFirebaseError('');
        setLiveData((prev) => mapFirebaseToAppState(snapshot, prev));
        if (snapshot?.settings) {
          setSettings((prev) => ({ ...prev, ...snapshot.settings }));
        }
      },
      onError: (err) => {
        setFirebaseError(err?.message || 'Firebase connection failed.');
      },
    });

    return () => unsubscribe();
  }, [mode]);

  const activeData = mode === 'DEMO' ? demoData : liveData;

  const isLiveStale =
    mode === 'LIVE' &&
    (!firebaseConfigured ||
      Boolean(firebaseError) ||
      isDeviceStale(liveData.lastUpdated, nowMs, settings.staleTimeoutSeconds));

  const systemOnline = mode === 'DEMO' ? true : !isLiveStale;
  const esp32Connected = mode === 'DEMO' ? demoData.esp32Connected : systemOnline && liveData.esp32Connected;

  const occupancyData = useMemo(
    () =>
      calculateOccupancy(
        activeData.crowd.totalEntries,
        activeData.crowd.totalExits,
        settings.maxCapacity
      ),
    [activeData.crowd.totalEntries, activeData.crowd.totalExits, settings.maxCapacity]
  );

  const safety = useMemo(
    () =>
      evaluateSafetyState({
        occupancy: occupancyData.occupancy,
        maxCapacity: settings.maxCapacity,
        environment: activeData.environment,
        settings,
        manualEvacuation: activeData.manualEvacuation,
        demoGateOverrides: mode === 'DEMO' ? demoData.demoGateOverrides : null,
      }),
    [
      occupancyData.occupancy,
      settings,
      activeData.environment,
      activeData.manualEvacuation,
      mode,
      demoData.demoGateOverrides,
    ]
  );

  const handleDemoAction = (action, payload = null) => {
    if (mode !== 'DEMO') return;
    setDemoData((prev) => applyDemoScenario(prev, action, settings, payload));
  };

  const handleSaveSettings = async (nextSettings) => {
    setSettings(nextSettings);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(nextSettings));
    } catch {
      // Ignore storage error
    }
    if (mode === 'LIVE' && firebaseConfigured) {
      await saveLiveSettings(nextSettings);
    }
  };

  const handleAcknowledgeAlert = async (alertId) => {
    if (mode === 'DEMO') {
      setDemoData((prev) => ({
        ...prev,
        alerts: prev.alerts.map((a) => (a.id === alertId ? { ...a, acknowledged: true } : a)),
      }));
    } else if (firebaseConfigured) {
      await acknowledgeLiveAlert(alertId);
    }
  };

  const handleAcknowledgeAll = async () => {
    if (mode === 'DEMO') {
      setDemoData((prev) => ({
        ...prev,
        alerts: prev.alerts.map((a) => ({ ...a, acknowledged: true })),
      }));
    } else if (firebaseConfigured) {
      const pending = liveData.alerts.filter((a) => !a.acknowledged);
      await Promise.all(pending.map((a) => acknowledgeLiveAlert(a.id)));
    }
  };

  const unackCount = activeData.alerts.filter((a) => !a.acknowledged).length;

  return (
    <div className="app-shell">
      <TopBar
        mode={mode}
        onModeChange={setMode}
        systemOnline={systemOnline}
        esp32Connected={esp32Connected}
        lastUpdated={activeData.lastUpdated}
        alerts={activeData.alerts}
        onOpenAlerts={() => setActivePage('alerts')}
      />

      <div className="app-body">
        <Sidebar
          activePage={activePage}
          onSelectPage={setActivePage}
          unackCount={unackCount}
        />

        <main className="main-content">
          <EmergencyBanner
            mode={mode}
            safety={safety}
            isLiveStale={isLiveStale}
            firebaseConfigured={firebaseConfigured}
            firebaseError={firebaseError}
            onSwitchToDemo={() => setMode('DEMO')}
          />

          {mode === 'DEMO' && (
            <DemoControlBar
              activeScenario={demoData.scenario}
              isDark={demoData.lighting.isDark}
              onTrigger={handleDemoAction}
            />
          )}

          {activePage === 'overview' && (
            <OverviewPage
              mode={mode}
              data={activeData}
              occupancyData={occupancyData}
              safety={safety}
              settings={settings}
              systemOnline={systemOnline}
              onNavigate={setActivePage}
              onDemoAction={handleDemoAction}
            />
          )}

          {activePage === 'analytics' && (
            <CrowdAnalyticsPage
              mode={mode}
              data={activeData}
              occupancyData={occupancyData}
              safety={safety}
              settings={settings}
            />
          )}

          {activePage === 'environment' && (
            <FireEnvironmentPage
              mode={mode}
              data={activeData}
              safety={safety}
              settings={settings}
            />
          )}

          {activePage === 'environment' && (
  <ArduinoSensorPanel
    connected={arduino.connected}
    connecting={arduino.connecting}
    error={arduino.error}
    readings={arduino.readings}
    onConnect={arduino.connect}
    onDisconnect={arduino.disconnect}
  />
)}

          {activePage === 'gates' && (
            <GateControlPage
              mode={mode}
              data={activeData}
              occupancyData={occupancyData}
              safety={safety}
              onDemoAction={handleDemoAction}
            />
          )}

          {activePage === 'lighting' && (
            <LightingControlPage
              mode={mode}
              data={activeData}
              safety={safety}
              onDemoAction={handleDemoAction}
            />
          )}

          {activePage === 'alerts' && (
            <AlertsPage
              mode={mode}
              alerts={activeData.alerts}
              onAcknowledge={handleAcknowledgeAlert}
              onAcknowledgeAll={handleAcknowledgeAll}
            />
          )}

          {activePage === 'settings' && (
            <SettingsPage
              mode={mode}
              settings={settings}
              onSaveSettings={handleSaveSettings}
            />
          )}

          <footer className="app-footer">
            <span>SMART PANDAL — Safety &amp; Crowd Monitoring System</span>
            <span>Safe Pandal. Happy Devotees.</span>
            <span>
              Mode: <strong>{mode}</strong> • Status:{' '}
              <strong
                className={
                  !systemOnline || safety.emergencyEvacuation || safety.crowdDanger
                    ? 'text-red'
                    : safety.systemStatus === 'CAUTION'
                      ? 'text-yellow'
                      : 'text-green'
                }
              >
                {!systemOnline
                  ? 'Offline'
                  : safety.systemStatus === 'SAFE'
                    ? 'Healthy'
                    : safety.systemStatus}
              </strong>
            </span>
          </footer>
        </main>
      </div>
    </div>
  );
}
