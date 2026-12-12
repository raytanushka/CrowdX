import React from 'react';
import { Lightbulb, Moon, Sun, Sparkles, Cpu } from 'lucide-react';

export function LightingControlPage({ mode, data, safety, onDemoAction }) {
  const isDemo = mode === 'DEMO';
  const { lighting } = data;
  const autoDarkOn = lighting.autoLighting && lighting.isDark && lighting.lightsOn;

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2>Lighting Control &amp; LDR Automation</h2>
          <p className="muted-sm">
            LDR ambient light sensing, automatic MOSFET lighting relay, and WS2812B LED strip status.
          </p>
        </div>
        {isDemo && <span className="demo-badge">DEMO DATA</span>}
      </div>

      {/* Automatic Darkness Explanation Banner */}
      <div className={`card lighting-status-banner ${autoDarkOn ? 'night-on' : ''}`}>
        <div className="lighting-banner-left">
          <div className={`bulb-badge lg ${lighting.lightsOn ? 'on' : 'off'}`}>
            <Lightbulb size={32} />
          </div>
          <div>
            <h3>
              {safety.emergencyEvacuation
                ? 'Emergency Strobe Lighting Active'
                : autoDarkOn
                  ? 'Automatic Lights Switched ON (Darkness Detected)'
                  : lighting.lightsOn
                    ? 'Pandals Lights are ON'
                    : 'Automatic Lights in Daylight Standby (OFF)'}
            </h3>
            <p className="muted-sm">
              {autoDarkOn
                ? 'The LDR sensor detected ambient darkness below threshold, automatically energizing the MOSFET floodlights and WS2812B decorative LED strip.'
                : 'Ambient light is sufficient (Daylight). Automatic lighting will activate automatically at dusk or when darkness is detected.'}
            </p>
          </div>
        </div>

        {isDemo && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onDemoAction('night_mode')}
          >
            {lighting.isDark ? <Sun size={16} /> : <Moon size={16} />}
            {lighting.isDark ? 'Simulate Daylight' : 'Simulate Night / Darkness'}
          </button>
        )}
      </div>

      <div className="sensor-cards-grid">
        <div className="card">
          <div className="card-header-row">
            <h3>LDR Sensor Status</h3>
            <span className="sensor-state-badge normal">ACTIVE</span>
          </div>
          <div className="kpi-val mono">{lighting.ldrValue ?? '--'}</div>
          <p className="muted-sm">
            Raw analog light reading (lower values indicate darker ambient conditions on pull-up divider).
          </p>
        </div>

        <div className="card">
          <div className="card-header-row">
            <h3>Day / Night Status</h3>
            {lighting.isDark ? <Moon size={20} className="accent-blue" /> : <Sun size={20} className="text-yellow" />}
          </div>
          <div className="kpi-val">{lighting.isDark ? 'NIGHT / DARK' : 'DAYLIGHT'}</div>
          <p className="muted-sm">
            {lighting.isDark ? 'Darkness threshold crossed' : 'Sufficient natural or ambient illumination'}
          </p>
        </div>

        <div className="card">
          <div className="card-header-row">
            <h3>Automatic Lighting (MOSFET)</h3>
            <Cpu size={18} />
          </div>
          <div className={`kpi-val ${lighting.lightsOn ? 'text-green' : ''}`}>
            {lighting.autoLighting ? (lighting.lightsOn ? 'AUTO — ON' : 'AUTO — OFF') : 'MANUAL'}
          </div>
          <p className="muted-sm">
            Controlled automatically by ESP32 LDR logic on MOSFET gate output.
          </p>
        </div>

        <div className="card">
          <div className="card-header-row">
            <h3>WS2812B LED Strip Status</h3>
            <Sparkles size={18} className="text-yellow" />
          </div>
          <div className="kpi-val" style={{ fontSize: '1.25rem' }}>
            {lighting.ledStripStatus}
          </div>
          <p className="muted-sm">
            Switches to flashing RED emergency evacuation beacon automatically if fire is detected.
          </p>
        </div>
      </div>
    </div>
  );
}
