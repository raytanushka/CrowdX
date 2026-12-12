import React from 'react';
import {
  CheckCircle2,
  UserPlus,
  AlertTriangle,
  ShieldAlert,
  Wind,
  Flame,
  RotateCcw,
  Moon,
  Sun,
} from 'lucide-react';

/**
 * DEMO MODE Simulation Control Panel with all 8 required scenario buttons.
 */
export function DemoControlBar({ activeScenario, isDark, onTrigger }) {
  return (
    <section className="demo-control-card" aria-label="Demo Simulation Controls">
      <div className="demo-control-header">
        <div>
          <span className="demo-pill-tag">DEMO DATA SIMULATOR</span>
          <h3>Scenario &amp; Hardware Test Controls</h3>
        </div>
        <p className="muted-sm">
          Trigger realistic crowd, gas, fire, and night lighting scenarios without hardware.
        </p>
      </div>

      <div className="demo-buttons-grid">
        <button
          type="button"
          className={`sim-btn sim-normal ${activeScenario === 'normal' ? 'is-active' : ''}`}
          onClick={() => onTrigger('normal')}
        >
          <CheckCircle2 size={15} />
          Normal operation
        </button>

        <button
          type="button"
          className="sim-btn sim-info"
          onClick={() => onTrigger('increase_crowd')}
        >
          <UserPlus size={15} />
          Increase crowd
        </button>

        <button
          type="button"
          className={`sim-btn sim-caution ${activeScenario === 'caution' ? 'is-active' : ''}`}
          onClick={() => onTrigger('caution')}
        >
          <AlertTriangle size={15} />
          Crowd caution
        </button>

        <button
          type="button"
          className={`sim-btn sim-danger ${activeScenario === 'danger' ? 'is-active' : ''}`}
          onClick={() => onTrigger('danger')}
        >
          <ShieldAlert size={15} />
          Crowd danger
        </button>

        <button
          type="button"
          className={`sim-btn sim-warning ${activeScenario === 'gas_warning' ? 'is-active' : ''}`}
          onClick={() => onTrigger('gas_warning')}
        >
          <Wind size={15} />
          Smoke/gas warning
        </button>

        <button
          type="button"
          className={`sim-btn sim-fire ${activeScenario === 'fire_emergency' ? 'is-active' : ''}`}
          onClick={() => onTrigger('fire_emergency')}
        >
          <Flame size={15} />
          Fire emergency
        </button>

        <button
          type="button"
          className={`sim-btn sim-night ${isDark ? 'is-active' : ''}`}
          onClick={() => onTrigger('night_mode')}
        >
          {isDark ? <Sun size={15} /> : <Moon size={15} />}
          {isDark ? 'Day mode' : 'Night mode'}
        </button>

        <button
          type="button"
          className="sim-btn sim-reset"
          onClick={() => onTrigger('reset')}
        >
          <RotateCcw size={15} />
          Reset simulation
        </button>
      </div>
    </section>
  );
}
