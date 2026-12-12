import React from 'react';
import {
  LayoutDashboard,
  Users,
  Flame,
  DoorOpen,
  Lightbulb,
  BellRing,
  Settings,
} from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', shortLabel: 'Overview', icon: LayoutDashboard },
  { id: 'analytics', label: 'Crowd Analytics', shortLabel: 'Analytics', icon: Users },
  { id: 'environment', label: 'Fire & Environment', shortLabel: 'Fire/Env', icon: Flame },
  { id: 'gates', label: 'Gate Control', shortLabel: 'Gates', icon: DoorOpen },
  { id: 'lighting', label: 'Lighting Control', shortLabel: 'Lighting', icon: Lightbulb },
  { id: 'alerts', label: 'Alert History', shortLabel: 'Alerts', icon: BellRing },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

export function Sidebar({ activePage, onSelectPage, unackCount = 0 }) {
  return (
    <>
      {/* Desktop / Tablet Sidebar */}
      <aside className="sidebar" aria-label="Main Navigation">
        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => onSelectPage(item.id)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {item.id === 'alerts' && unackCount > 0 && (
                  <span className="nav-badge">{unackCount}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer-card">
          <div className="sidebar-footer-title">Local ESP32 Safety</div>
          <p>
            Emergency gate opening &amp; buzzer triggers run locally on the ESP32 even if Wi-Fi drops.
          </p>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav" aria-label="Mobile Navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`mobile-nav-btn ${isActive ? 'active' : ''}`}
              onClick={() => onSelectPage(item.id)}
            >
              <Icon size={18} />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
