import React, { useEffect, useState } from 'react';
import { Bell, Wifi, WifiOff, Radio, Cpu, ShieldCheck, AlertTriangle } from 'lucide-react';

export function TopBar({
  mode,
  onModeChange,
  systemOnline,
  esp32Connected,
  lastUpdated,
  alerts = [],
  onOpenAlerts,
}) {
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );
  const [bellOpen, setBellOpen] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setClock(
        new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const unackCount = alerts.filter((a) => !a.acknowledged).length;

  return (
    <header className="topbar">
      <div className="brand-block">
        <div className="brand-logo" aria-hidden="true">
          {/* Festival Pandal Crest SVG */}
          <svg viewBox="0 0 40 40" className="brand-svg">
            <defs>
              <linearGradient id="crestGold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fde047" />
                <stop offset="50%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#ea580c" />
              </linearGradient>
            </defs>
            <rect x="2" y="2" width="36" height="36" rx="10" fill="#0f2347" stroke="#f59e0b" strokeWidth="1.5" />
            <polygon points="8,24 20,8 32,24" fill="url(#crestGold)" />
            <rect x="11" y="24" width="4" height="9" fill="#fbbf24" />
            <rect x="25" y="24" width="4" height="9" fill="#fbbf24" />
            <path d="M16,33 L16,25 Q20,20 24,25 L24,33 Z" fill="#fef08a" />
            <circle cx="20" cy="6.5" r="2" fill="#fde047" />
          </svg>
        </div>
        <div className="brand-text">
          <div className="brand-title-row">
            <h1 className="brand-title">SMART PANDAL</h1>
            <span className="brand-tagline">Safe Pandal. Happy Devotees.</span>
          </div>
          <p className="brand-subtitle">Safety &amp; Crowd Monitoring System</p>
        </div>
      </div>

      <div className="topbar-status-group">
        {/* Mode Switcher: DEMO vs LIVE */}
        <div className="mode-switch" role="group" aria-label="Operating Mode">
          <button
            type="button"
            className={`mode-btn ${mode === 'DEMO' ? 'active demo' : ''}`}
            onClick={() => onModeChange('DEMO')}
          >
            <Cpu size={14} />
            DEMO MODE
          </button>
          <button
            type="button"
            className={`mode-btn ${mode === 'LIVE' ? 'active live' : ''}`}
            onClick={() => onModeChange('LIVE')}
          >
            <Radio size={14} />
            LIVE MODE
          </button>
        </div>

        {/* System Online / Offline Pill */}
        <div className={`status-pill ${systemOnline ? 'online' : 'offline'}`}>
          <span className={`pulse-dot ${systemOnline ? 'green' : 'red'}`} />
          <span>{systemOnline ? 'System Online' : 'System Offline'}</span>
        </div>

        {/* ESP32 Wi-Fi Status Pill */}
        <div className={`status-pill ${esp32Connected ? 'wifi-on' : 'wifi-off'}`}>
          {esp32Connected ? <Wifi size={15} /> : <WifiOff size={15} />}
          <span>{esp32Connected ? 'ESP32 Connected' : 'ESP32 Disconnected'}</span>
        </div>

        {/* Live Clock */}
        <div className="status-pill clock-pill" title={lastUpdated ? `Last data: ${new Date(lastUpdated).toLocaleTimeString()}` : ''}>
          <span className="mono">{clock}</span>
        </div>

        {/* Notification Bell */}
        <div className="bell-wrapper">
          <button
            type="button"
            className="bell-btn"
            aria-label="Open notifications"
            onClick={() => setBellOpen((o) => !o)}
          >
            <Bell size={18} />
            {unackCount > 0 && <span className="bell-badge">{unackCount}</span>}
          </button>

          {bellOpen && (
            <div className="bell-dropdown">
              <div className="bell-dropdown-header">
                <span>Recent Notifications ({unackCount} unread)</span>
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => {
                    setBellOpen(false);
                    onOpenAlerts();
                  }}
                >
                  View All
                </button>
              </div>
              <div className="bell-dropdown-list">
                {alerts.slice(0, 4).map((a) => (
                  <div key={a.id} className={`bell-item sev-${a.severity.toLowerCase()}`}>
                    <div className="bell-item-top">
                      {a.severity === 'Information' ? <ShieldCheck size={14} /> : <AlertTriangle size={14} />}
                      <strong>{a.type}</strong>
                    </div>
                    <p>{a.description}</p>
                    <small>{a.timeStr}</small>
                  </div>
                ))}
                {alerts.length === 0 && <p className="muted-sm">No alerts recorded.</p>}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
