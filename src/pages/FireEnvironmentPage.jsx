import React from 'react';
import { Wind, CloudFog, Flame, Thermometer, Droplets, CheckCircle2, XCircle } from 'lucide-react';
import { EnvironmentTrendChart } from '../components/Charts';

function SensorStatusBadge({ state }) {
  const cls = state === 'DANGER' ? 'danger' : state === 'WARNING' ? 'warning' : 'normal';
  return <span className={`sensor-state-badge ${cls}`}>{state}</span>;
}

export function FireEnvironmentPage({ mode, data, safety, settings }) {
  const isDemo = mode === 'DEMO';
  const { envEval } = safety;
  const connected = data.environment.sensorsConnected || {
    mq135: true,
    mq2: true,
    flame: true,
    dht11: true,
  };
  const lastUpdated = data.lastUpdated
    ? new Date(data.lastUpdated).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : 'Never';

  const cards = [
    {
      id: 'mq135',
      title: 'MQ-135 — Air-Quality Indicator',
      icon: Wind,
      reading: `${envEval.mq135Value} (Indicative Index)`,
      sub: `Warning ≥ ${settings.mq135WarningThreshold} • Danger ≥ ${settings.mq135DangerThreshold}`,
      disclaimer: 'Indicative prototype reading (not certified AQI)',
      state: envEval.mq135State,
      connected: connected.mq135,
    },
    {
      id: 'mq2',
      title: 'MQ-2 — Smoke & Combustible Gas',
      icon: CloudFog,
      reading: `${envEval.mq2Value} (Indicative Index)`,
      sub: `Warning ≥ ${settings.mq2WarningThreshold} • Danger ≥ ${settings.mq2DangerThreshold}`,
      disclaimer: 'Indicative prototype reading (not certified gas ppm)',
      state: envEval.mq2State,
      connected: connected.mq2,
    },
    {
      id: 'flame',
      title: 'Flame Sensor — Fire Detection',
      icon: Flame,
      reading: envEval.flameDetected ? 'FIRE / FLAME DETECTED' : 'No Flame Detected',
      sub: 'IR optical flame sensor (Active LOW trigger on ESP32)',
      disclaimer: 'Triggers immediate local evacuation override on ESP32',
      state: envEval.flameState,
      connected: connected.flame,
    },
    {
      id: 'dht11',
      title: 'DHT11 — Temperature & Humidity',
      icon: Thermometer,
      reading: `${envEval.temperature} °C  |  ${envEval.humidity}% RH`,
      sub: `Temp Warning ≥ ${settings.tempWarningThreshold}°C • Critical ≥ ${settings.tempCriticalThreshold}°C`,
      disclaimer: 'Digital ambient thermal & relative humidity sensor',
      state: envEval.tempState,
      connected: connected.dht11,
    },
  ];

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2>Fire &amp; Environment Monitoring</h2>
          <p className="muted-sm">
            Individual sensor diagnostics for MQ-135, MQ-2, Flame Detector, and DHT11.
          </p>
        </div>
        {isDemo && <span className="demo-badge">DEMO DATA</span>}
      </div>

      <div className="sensor-cards-grid">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.id} className={`card sensor-detail-card state-${c.state.toLowerCase()}`}>
              <div className="sensor-detail-top">
                <div className="sensor-title-group">
                  <div className="sensor-icon-circle">
                    <Icon size={22} />
                  </div>
                  <h3>{c.title}</h3>
                </div>
                <SensorStatusBadge state={c.state} />
              </div>

              <div className="sensor-detail-reading mono">{c.reading}</div>
              <p className="muted-sm">{c.sub}</p>
              <div className="prototype-disclaimer">{c.disclaimer}</div>

              <div className="sensor-detail-footer">
                <span className="inline-icon">
                  {c.connected ? (
                    <>
                      <CheckCircle2 size={14} className="text-green" /> Sensor Connected
                    </>
                  ) : (
                    <>
                      <XCircle size={14} className="text-red" /> Sensor Disconnected
                    </>
                  )}
                </span>
                <span className="muted-xs">Last updated: {lastUpdated}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card">
        <div className="card-header-row">
          <h3>Environmental Sensor History</h3>
          <span className="muted-sm inline-icon">
            <Droplets size={14} /> Current Humidity: {envEval.humidity}%
          </span>
        </div>
        <EnvironmentTrendChart history={data.crowdHistory} />
      </div>
    </div>
  );
}
