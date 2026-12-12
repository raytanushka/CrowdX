import React from 'react';
import { DoorOpen, DoorClosed, Lock, ShieldAlert, ArrowRightLeft, RotateCcw } from 'lucide-react';

export function GateControlPage({
  mode,
  data,
  occupancyData,
  safety,
  onDemoAction,
}) {
  const isDemo = mode === 'DEMO';
  const gate1Open = safety.gate1Status === 'OPEN';
  const gate2Open = safety.gate2Status === 'OPEN';
  const canManualTest = isDemo && !safety.emergencyEvacuation;

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2>Gate Control &amp; IR Direction Tracking</h2>
          <p className="muted-sm">
            Dual SG90 servo gate status, automatic safety interlocks, and 4-IR directional counters.
          </p>
        </div>
        {isDemo && <span className="demo-badge">DEMO DATA</span>}
      </div>

      {/* Automatic Control Status Banner */}
      <div className={`card gate-policy-card ${safety.emergencyEvacuation ? 'evac' : safety.crowdDanger ? 'danger' : ''}`}>
        <div className="gate-policy-left">
          <ShieldAlert size={22} />
          <div>
            <strong>Automatic Gate-Control Status:</strong> {safety.gateControlReason}
          </div>
        </div>
        {isDemo && data.demoGateOverrides && !safety.emergencyEvacuation && (
          <button
            type="button"
            className="btn btn-sm btn-outline"
            onClick={() => onDemoAction('clear_gate_overrides')}
          >
            <RotateCcw size={14} /> Restore Auto Mode
          </button>
        )}
      </div>

      {/* Two Gate Cards */}
      <div className="two-col-grid">
        {/* Entry Gate 1 */}
        <div className={`card gate-card ${gate1Open ? 'gate-open' : 'gate-closed'}`}>
          <div className="card-header-row">
            <h3>Entry Gate 1 (SG90 Servo #1)</h3>
            <span className={`gate-status-pill ${gate1Open ? 'open' : 'closed'}`}>
              {gate1Open ? <DoorOpen size={15} /> : <DoorClosed size={15} />}
              {safety.gate1Status}
            </span>
          </div>

          <p className="muted-sm">
            Primary devotee entrance. Automatically closes when crowd density exceeds danger
            threshold, and forces OPEN during emergency evacuation.
          </p>

          <div className="ir-sensor-box">
            <div className="ir-title">
              <ArrowRightLeft size={14} /> IR Pair (Gate 1): Sensor A (Outside) → Sensor B (Inside)
            </div>
            <div className="ir-rule">A → B = ENTRY &nbsp;|&nbsp; B → A = EXIT</div>
          </div>

          <div className="gate-controls-row">
            {isDemo ? (
              <>
                <button
                  type="button"
                  className="btn btn-green"
                  disabled={!canManualTest}
                  onClick={() =>
                    onDemoAction('demo_gate_toggle', { gateKey: 'gate1', nextState: 'OPEN' })
                  }
                >
                  Test OPEN (Demo)
                </button>
                <button
                  type="button"
                  className="btn btn-red"
                  disabled={!canManualTest}
                  onClick={() =>
                    onDemoAction('demo_gate_toggle', { gateKey: 'gate1', nextState: 'CLOSED' })
                  }
                >
                  Test CLOSE (Demo)
                </button>
              </>
            ) : (
              <div className="locked-notice">
                <Lock size={14} /> Manual controls disabled in LIVE MODE — Hardware follows local
                ESP32 safety logic.
              </div>
            )}
          </div>
          {isDemo && safety.emergencyEvacuation && (
            <p className="text-red muted-xs">
              Manual gate closing disabled: Emergency Evacuation locks all gates OPEN.
            </p>
          )}
        </div>

        {/* Entry Gate 2 */}
        <div className={`card gate-card ${gate2Open ? 'gate-open' : 'gate-closed'}`}>
          <div className="card-header-row">
            <h3>Entry Gate 2 / Exit Gate (SG90 Servo #2)</h3>
            <span className={`gate-status-pill ${gate2Open ? 'open' : 'closed'}`}>
              {gate2Open ? <DoorOpen size={15} /> : <DoorClosed size={15} />}
              {safety.gate2Status}
            </span>
          </div>

          <p className="muted-sm">
            Secondary entry &amp; dedicated exit corridor. Never closed during Crowd Danger or
            Emergency Evacuation so devotees can always exit safely.
          </p>

          <div className="ir-sensor-box">
            <div className="ir-title">
              <ArrowRightLeft size={14} /> IR Pair (Gate 2): Sensor A (Outside) → Sensor B (Inside)
            </div>
            <div className="ir-rule">
              Last Direction: <strong>{data.crowd.irSensors?.lastDirection || 'Monitoring'}</strong>
            </div>
          </div>

          <div className="gate-controls-row">
            {isDemo ? (
              <>
                <button
                  type="button"
                  className="btn btn-green"
                  disabled={!canManualTest}
                  onClick={() =>
                    onDemoAction('demo_gate_toggle', { gateKey: 'gate2', nextState: 'OPEN' })
                  }
                >
                  Test OPEN (Demo)
                </button>
                <button
                  type="button"
                  className="btn btn-red"
                  disabled={!canManualTest || safety.crowdDanger}
                  title={
                    safety.crowdDanger
                      ? 'Exit gate cannot be closed during Crowd Danger'
                      : undefined
                  }
                  onClick={() =>
                    onDemoAction('demo_gate_toggle', { gateKey: 'gate2', nextState: 'CLOSED' })
                  }
                >
                  Test CLOSE (Demo)
                </button>
              </>
            ) : (
              <div className="locked-notice">
                <Lock size={14} /> Manual controls disabled in LIVE MODE — Hardware follows local
                ESP32 safety logic.
              </div>
            )}
          </div>
          {isDemo && safety.crowdDanger && (
            <p className="text-yellow muted-xs">
              Safety Lock: Exit Gate 2 cannot be closed while Crowd Danger is active.
            </p>
          )}
        </div>
      </div>

      {/* Counters Summary */}
      <div className="kpi-grid-3">
        <div className="card kpi-card">
          <div className="kpi-label">Total Entries</div>
          <div className="kpi-val mono text-green">{occupancyData.totalEntries}</div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-label">Total Exits</div>
          <div className="kpi-val mono text-orange">{occupancyData.totalExits}</div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-label">Rejected Entries (Gate Closed)</div>
          <div className="kpi-val mono text-red">{data.crowd.rejectedEntries || 0}</div>
        </div>
      </div>

      {/* Gate Activity History */}
      <div className="card">
        <div className="card-header-row">
          <h3>Gate Activity History</h3>
          <span className="muted-sm">Recent automated &amp; test transitions</span>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Gate</th>
                <th>Action</th>
                <th>Reason / Rule</th>
              </tr>
            </thead>
            <tbody>
              {data.gateHistory.map((item) => (
                <tr key={item.id}>
                  <td className="mono">{item.time}</td>
                  <td>{item.gate}</td>
                  <td>
                    <span
                      className={`gate-status-pill sm ${
                        item.action.includes('OPEN') ? 'open' : 'closed'
                      }`}
                    >
                      {item.action}
                    </span>
                  </td>
                  <td>{item.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
