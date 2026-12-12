import React from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  AlertOctagon,
  Users,
  LogIn,
  LogOut,
  Thermometer,
  Droplets,
  Wind,
  CloudFog,
  Flame,
  Lightbulb,
  Moon,
  Sun,
  Siren,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CrowdDensityGauge, CrowdTrendChart } from '../components/Charts';
import { PandalVisual } from '../components/PandalVisual';

export function OverviewPage({
  mode,
  data,
  occupancyData,
  safety,
  settings,
  systemOnline,
  onNavigate,
  onDemoAction,
}) {
  const { envEval } = safety;
  const isDemo = mode === 'DEMO';
  const lastUpdatedStr = data.lastUpdated
    ? new Date(data.lastUpdated).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : 'Waiting for data...';

  const statusMeta = {
    SAFE: { label: 'SAFE', cls: 'status-safe', Icon: ShieldCheck },
    CAUTION: { label: 'CAUTION', cls: 'status-caution', Icon: AlertTriangle },
    DANGER: { label: 'DANGER', cls: 'status-danger', Icon: ShieldAlert },
    EVACUATE: { label: 'EVACUATE', cls: 'status-evacuate', Icon: AlertOctagon },
  }[safety.systemStatus];

  const StatusIcon = statusMeta.Icon;

  return (
    <div className="page-stack">
      {/* Row 1: System Status | Current Crowd + Gauge | Entry / Exit */}
      <div className="overview-top-grid">
        {/* System Status Card */}
        <div className={`card status-hero-card ${statusMeta.cls}`}>
          <div className="card-header-row">
            <span className="card-kicker">System Status</span>
            {isDemo && <span className="demo-badge">DEMO DATA</span>}
          </div>
          <div className="status-hero-body">
            <div className="status-shield-ring">
              <StatusIcon size={40} />
            </div>
            <div>
              <div className={`status-pill-xl ${statusMeta.cls}`}>{statusMeta.label}</div>
              <p className="status-hero-msg">{safety.statusMessage}</p>
            </div>
          </div>
          <div className="status-hero-meta">
            <span>
              Link: <strong>{systemOnline ? 'Online' : 'Offline'}</strong>
            </span>
            <span>
              ESP32 Wi-Fi: <strong>{data.esp32Connected ? 'Connected' : 'Disconnected'}</strong>
            </span>
            <span>
              Buzzer:{' '}
              <strong>
                {safety.buzzerActive ? (
                  <span className="text-red inline-icon">
                    <Volume2 size={13} /> ACTIVE
                  </span>
                ) : (
                  <span className="inline-icon">
                    <VolumeX size={13} /> Standby
                  </span>
                )}
              </strong>
            </span>
          </div>
        </div>

        {/* Current Crowd + Live Density Gauge */}
        <div className="card crowd-hero-card">
          <div className="card-header-row">
            <span className="card-kicker">Current Crowd &amp; Density</span>
            {isDemo && <span className="demo-badge">DEMO DATA</span>}
          </div>
          <div className="crowd-hero-split">
            <div className="crowd-count-col">
              <div className="crowd-big-number">
                <Users size={26} className="accent-blue" />
                <span className="mono">{occupancyData.occupancy}</span>
                <span className="crowd-cap">/ {settings.maxCapacity}</span>
              </div>
              <div className="muted-sm">Total Occupancy (Clamped 0–{settings.maxCapacity})</div>
              <div className="crowd-sub-stats">
                <span>
                  Density: <strong className="mono">{safety.densityPercent}%</strong>
                </span>
                <span>
                  Remaining:{' '}
                  <strong className="mono">
                    {Math.max(0, settings.maxCapacity - occupancyData.occupancy)}
                  </strong>
                </span>
              </div>
            </div>
            <div className="crowd-gauge-col">
              <CrowdDensityGauge
                densityPercent={safety.densityPercent}
                cautionThreshold={settings.cautionThreshold}
                dangerThreshold={settings.dangerThreshold}
                emergencyEvacuation={safety.emergencyEvacuation}
              />
            </div>
          </div>
        </div>

        {/* Entry / Exit / Net Count Card */}
        <div className="card entry-exit-card">
          <div className="card-header-row">
            <span className="card-kicker">Gate Flow Counters</span>
            {isDemo && <span className="demo-badge">DEMO DATA</span>}
          </div>
          <div className="flow-pair">
            <div className="flow-box">
              <span className="flow-label text-green">
                <LogIn size={15} /> Entries
              </span>
              <span className="flow-num mono">{occupancyData.totalEntries}</span>
            </div>
            <div className="flow-divider" />
            <div className="flow-box">
              <span className="flow-label text-orange">
                <LogOut size={15} /> Exits
              </span>
              <span className="flow-num mono">{occupancyData.totalExits}</span>
            </div>
          </div>
          <div className="net-pill">
            Net Occupancy: <strong className="mono">{occupancyData.occupancy}</strong>
            {data.crowd.rejectedEntries > 0 && (
              <span className="rejected-tag">• {data.crowd.rejectedEntries} Rejected</span>
            )}
          </div>
        </div>
      </div>

      {/* Row 2: Live Pandal Monitor | Environment Monitoring | Crowd Trend */}
      <div className="overview-mid-grid">
        {/* Live Pandal Visual */}
        <div className="card">
          <div className="card-header-row">
            <h3>Live Crowd &amp; Gate Monitor</h3>
            <span className={`live-dot-label ${systemOnline ? 'on' : 'off'}`}>
              <span className="dot" /> {isDemo ? 'Simulated' : systemOnline ? 'Live' : 'Offline'}
            </span>
          </div>
          <PandalVisual
            densityPercent={safety.densityPercent}
            gate1Status={safety.gate1Status}
            gate2Status={safety.gate2Status}
            isDark={data.lighting.isDark}
            lightsOn={data.lighting.lightsOn}
            flameDetected={envEval.flameDetected}
            mq2State={envEval.mq2State}
            emergencyEvacuation={safety.emergencyEvacuation}
          />
        </div>

        {/* Environment Monitoring 2x2 */}
        <div className="card">
          <div className="card-header-row">
            <h3>Environment Monitoring</h3>
            <button type="button" className="link-btn" onClick={() => onNavigate('environment')}>
              Details →
            </button>
          </div>
          <div className="env-mini-grid">
            <div className={`mini-sensor-box state-${envEval.mq2State.toLowerCase()}`}>
              <div className="mini-sensor-top">
                <CloudFog size={18} />
                <span>Smoke / Gas (MQ-2)</span>
              </div>
              <div className="mini-sensor-val">{envEval.mq2State}</div>
              <div className="mini-sensor-sub">
                Indicative: <strong className="mono">{envEval.mq2Value}</strong>
              </div>
            </div>

            <div className={`mini-sensor-box state-${envEval.mq135State.toLowerCase()}`}>
              <div className="mini-sensor-top">
                <Wind size={18} />
                <span>Air Quality (MQ-135)</span>
              </div>
              <div className="mini-sensor-val">{envEval.mq135State}</div>
              <div className="mini-sensor-sub">
                Indicative: <strong className="mono">{envEval.mq135Value}</strong>
              </div>
            </div>

            <div className={`mini-sensor-box state-${envEval.tempState.toLowerCase()}`}>
              <div className="mini-sensor-top">
                <Thermometer size={18} />
                <span>Temp &amp; Humidity</span>
              </div>
              <div className="mini-sensor-val mono">{envEval.temperature} °C</div>
              <div className="mini-sensor-sub inline-icon">
                <Droplets size={12} /> Humidity: <strong className="mono">{envEval.humidity}%</strong>
              </div>
            </div>

            <div className={`mini-sensor-box state-${envEval.flameState.toLowerCase()}`}>
              <div className="mini-sensor-top">
                <Flame size={18} />
                <span>Flame Sensor</span>
              </div>
              <div className="mini-sensor-val">
                {envEval.flameDetected ? 'FLAME DETECTED' : 'Not Detected'}
              </div>
              <div className="mini-sensor-sub">IR Optical Fire Detector</div>
            </div>
          </div>
          <p className="prototype-note">
            Note: MQ-2 &amp; MQ-135 values are indicative prototype readings (not certified AQI/ppm).
            Updated: {lastUpdatedStr}
          </p>
        </div>

        {/* Crowd Trend */}
        <div className="card">
          <div className="card-header-row">
            <h3>Crowd Trend</h3>
            <span className="muted-sm">Capacity: {settings.maxCapacity}</span>
          </div>
          <CrowdTrendChart history={data.crowdHistory} maxCapacity={settings.maxCapacity} />
        </div>
      </div>

      {/* Row 3: Lighting Card | Emergency Mode Banner Card | Recent Alerts */}
      <div className="overview-bottom-grid">
        {/* Lighting Status */}
        <div className="card lighting-mini-card">
          <div className="card-header-row">
            <h3>Lighting</h3>
            <button type="button" className="link-btn" onClick={() => onNavigate('lighting')}>
              Configure →
            </button>
          </div>
          <div className="lighting-mini-body">
            <div className={`bulb-badge ${data.lighting.lightsOn ? 'on' : 'off'}`}>
              <Lightbulb size={30} />
            </div>
            <div>
              <div className="lighting-big-state">
                {data.lighting.lightsOn ? 'ON' : 'OFF'}
              </div>
              <div className="muted-sm inline-icon">
                {data.lighting.isDark ? <Moon size={14} /> : <Sun size={14} />}
                {data.lighting.isDark ? 'Night Mode Active (Darkness)' : 'Daylight Mode'}
              </div>
              <div className="muted-xs">{data.lighting.ledStripStatus}</div>
            </div>
          </div>
        </div>

        {/* Emergency Evacuation Card */}
        <div className={`card emergency-action-card ${safety.emergencyEvacuation ? 'is-active' : ''}`}>
          <div className="emergency-card-left">
            <div className="emergency-title-row">
              <Siren size={26} />
              <div>
                <div className="emergency-heading">
                  EMERGENCY MODE{' '}
                  <span className={`em-pill ${safety.emergencyEvacuation ? 'on' : 'off'}`}>
                    {safety.emergencyEvacuation ? 'ACTIVE' : 'OFF'}
                  </span>
                </div>
                <p className="emergency-desc">
                  {safety.emergencyEvacuation
                    ? 'ALL GATES FORCED OPEN — Evacuation override is active!'
                    : 'Monitoring fire, smoke, and critical hazards. Local ESP32 override ready.'}
                </p>
              </div>
            </div>
          </div>

          <div className="emergency-card-right">
            {isDemo ? (
              <button
                type="button"
                className={`btn-evac-toggle ${safety.emergencyEvacuation ? 'deactivate' : 'activate'}`}
                onClick={() => onDemoAction('toggle_evacuation')}
              >
                {safety.emergencyEvacuation
                  ? 'CLEAR EVACUATION MODE'
                  : 'ACTIVATE EVACUATION MODE'}
              </button>
            ) : (
              <div className="live-lock-note">
                Hardware-controlled via ESP32 local safety logic
              </div>
            )}
          </div>
        </div>

        {/* Recent Alerts */}
        <div className="card recent-alerts-card">
          <div className="card-header-row">
            <h3>Recent Alerts</h3>
            <button type="button" className="link-btn" onClick={() => onNavigate('alerts')}>
              View All →
            </button>
          </div>
          <div className="recent-alerts-list">
            {data.alerts.slice(0, 3).map((alert) => (
              <div key={alert.id} className={`recent-alert-row sev-${alert.severity.toLowerCase()}`}>
                <span className="recent-alert-time mono">{alert.timeStr}</span>
                <span className="recent-alert-text">{alert.type}</span>
                <span className={`sev-chip ${alert.severity.toLowerCase()}`}>{alert.severity}</span>
              </div>
            ))}
            {data.alerts.length === 0 && <p className="muted-sm">No alerts recorded yet.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
