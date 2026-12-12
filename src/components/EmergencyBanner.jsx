import React from 'react';
import { AlertOctagon, AlertTriangle, Cpu, WifiOff, ShieldAlert } from 'lucide-react';

export function EmergencyBanner({
  mode,
  safety,
  isLiveStale,
  firebaseConfigured,
  firebaseError,
  onSwitchToDemo,
}) {
  return (
    <div className="banners-stack">
      {/* Mode Clarity Banner */}
      {mode === 'DEMO' ? (
        <div className="banner banner-demo" role="status">
          <Cpu size={18} />
          <div>
            <strong>DEMO DATA ACTIVE — Simulated Environment:</strong> All sensor counts, gas
            readings, and gate events are simulated for testing &amp; demonstration. Switch to{' '}
            <strong>LIVE MODE</strong> only when your ESP32 &amp; Firebase database are connected.
          </div>
        </div>
      ) : (
        (!firebaseConfigured || isLiveStale || firebaseError) && (
          <div className="banner banner-offline" role="alert">
            <WifiOff size={18} />
            <div className="banner-flex">
              <div>
                <strong>
                  {!firebaseConfigured
                    ? 'FIREBASE NOT CONFIGURED (LIVE MODE): '
                    : 'ESP32 OFFLINE / STALE DATA (LIVE MODE): '}
                </strong>
                {firebaseError
                  ? firebaseError
                  : !firebaseConfigured
                    ? 'No Firebase credentials found in .env. Live mode will not fabricate fake values.'
                    : 'No fresh heartbeat received from ESP32 within timeout. Hardware may be offline or disconnected.'}
              </div>
              <button type="button" className="btn btn-sm btn-outline" onClick={onSwitchToDemo}>
                Switch to DEMO MODE
              </button>
            </div>
          </div>
        )
      )}

      {/* Priority 1: Emergency Evacuation Banner */}
      {safety.emergencyEvacuation && (
        <div className="banner banner-evacuate" role="alert">
          <AlertOctagon size={24} className="spin-pulse" />
          <div>
            <div className="banner-evac-title">EVACUATE — EMERGENCY EVACUATION ACTIVATED</div>
            <div>{safety.statusMessage}</div>
          </div>
        </div>
      )}

      {/* Priority 2: Crowd Danger Banner */}
      {!safety.emergencyEvacuation && safety.crowdDanger && (
        <div className="banner banner-danger" role="alert">
          <ShieldAlert size={22} />
          <div>
            <strong>CROWD DANGER ({safety.densityPercent}%):</strong> {safety.statusMessage}
          </div>
        </div>
      )}

      {/* Priority 3: Caution / Env Warning Banner */}
      {!safety.emergencyEvacuation && !safety.crowdDanger && safety.systemStatus === 'CAUTION' && (
        <div className="banner banner-caution" role="status">
          <AlertTriangle size={20} />
          <div>
            <strong>CAUTION ADVISORY:</strong> {safety.statusMessage}
          </div>
        </div>
      )}
    </div>
  );
}
