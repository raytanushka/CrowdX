import React, { useEffect, useState } from 'react';
import { Save, RotateCcw, CheckCircle2 } from 'lucide-react';
import { DEFAULT_SETTINGS } from '../utils/calculations';

export function SettingsPage({ mode, settings, onSaveSettings }) {
  const [form, setForm] = useState(settings);
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleNum = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: Number(value) }));
  };

  const handleBool = (key, checked) => {
    setForm((prev) => ({ ...prev, [key]: checked }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const sanitized = {
      ...form,
      maxCapacity: Math.max(10, Number(form.maxCapacity) || 600),
      cautionThreshold: Math.min(90, Math.max(10, Number(form.cautionThreshold) || 60)),
      dangerThreshold: Math.min(100, Math.max(20, Number(form.dangerThreshold) || 85)),
    };
    if (sanitized.cautionThreshold >= sanitized.dangerThreshold) {
      sanitized.cautionThreshold = Math.max(10, sanitized.dangerThreshold - 10);
    }
    await onSaveSettings(sanitized);
    setSavedNotice(
      mode === 'LIVE'
        ? 'Settings saved & pushed to Firebase /pandal/settings.'
        : 'Settings saved locally for DEMO simulation.'
    );
    setTimeout(() => setSavedNotice(''), 4000);
  };

  const handleReset = async () => {
    setForm(DEFAULT_SETTINGS);
    await onSaveSettings(DEFAULT_SETTINGS);
    setSavedNotice('Default safety thresholds restored.');
    setTimeout(() => setSavedNotice(''), 4000);
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2>System Configuration &amp; Threshold Settings</h2>
          <p className="muted-sm">
            Configure pandal capacity, crowd density thresholds, environmental limits, and alerts.
          </p>
        </div>
        {mode === 'DEMO' && <span className="demo-badge">DEMO MODE</span>}
      </div>

      {savedNotice && (
        <div className="banner banner-success">
          <CheckCircle2 size={18} />
          <span>{savedNotice}</span>
        </div>
      )}

      <form className="settings-grid" onSubmit={handleSubmit}>
        <div className="card">
          <h3>Crowd Capacity &amp; Density Rules</h3>
          <div className="form-field">
            <label htmlFor="maxCapacity">Pandal Maximum Capacity (people)</label>
            <input
              id="maxCapacity"
              type="number"
              min="10"
              max="50000"
              value={form.maxCapacity}
              onChange={(e) => handleNum('maxCapacity', e.target.value)}
            />
          </div>

          <div className="form-row-2">
            <div className="form-field">
              <label htmlFor="cautionThreshold">Caution Density Threshold (%)</label>
              <input
                id="cautionThreshold"
                type="number"
                min="10"
                max="95"
                value={form.cautionThreshold}
                onChange={(e) => handleNum('cautionThreshold', e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="dangerThreshold">Danger Density Threshold (%)</label>
              <input
                id="dangerThreshold"
                type="number"
                min="20"
                max="100"
                value={form.dangerThreshold}
                onChange={(e) => handleNum('dangerThreshold', e.target.value)}
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="surgeEntriesPerMin">Entry Surge Alert Threshold (people/min)</label>
            <input
              id="surgeEntriesPerMin"
              type="number"
              min="5"
              max="500"
              value={form.surgeEntriesPerMin}
              onChange={(e) => handleNum('surgeEntriesPerMin', e.target.value)}
            />
          </div>
        </div>

        <div className="card">
          <h3>Fire &amp; Environment Thresholds</h3>
          <div className="form-row-2">
            <div className="form-field">
              <label htmlFor="tempWarningThreshold">Temperature Warning (°C)</label>
              <input
                id="tempWarningThreshold"
                type="number"
                min="20"
                max="80"
                value={form.tempWarningThreshold}
                onChange={(e) => handleNum('tempWarningThreshold', e.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="tempCriticalThreshold">Temperature Critical Evac (°C)</label>
              <input
                id="tempCriticalThreshold"
                type="number"
                min="30"
                max="100"
                value={form.tempCriticalThreshold}
                onChange={(e) => handleNum('tempCriticalThreshold', e.target.value)}
              />
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-field">
              <label htmlFor="mq2WarningThreshold">MQ-2 Smoke/Gas Warning (Indicative)</label>
              <input
                id="mq2WarningThreshold"
                type="number"
                min="100"
                max="4095"
                value={form.mq2WarningThreshold}
                onChange={(e) => handleNum('mq2WarningThreshold', e.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="mq2DangerThreshold">MQ-2 Smoke/Gas Critical (Indicative)</label>
              <input
                id="mq2DangerThreshold"
                type="number"
                min="150"
                max="4095"
                value={form.mq2DangerThreshold}
                onChange={(e) => handleNum('mq2DangerThreshold', e.target.value)}
              />
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-field">
              <label htmlFor="mq135WarningThreshold">MQ-135 Air Quality Warning</label>
              <input
                id="mq135WarningThreshold"
                type="number"
                min="100"
                max="4095"
                value={form.mq135WarningThreshold}
                onChange={(e) => handleNum('mq135WarningThreshold', e.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="mq135DangerThreshold">MQ-135 Air Quality Danger</label>
              <input
                id="mq135DangerThreshold"
                type="number"
                min="150"
                max="4095"
                value={form.mq135DangerThreshold}
                onChange={(e) => handleNum('mq135DangerThreshold', e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="card">
          <h3>Notification &amp; Hardware Preferences</h3>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={form.buzzerEnabled}
              onChange={(e) => handleBool('buzzerEnabled', e.target.checked)}
            />
            <span>Enable ESP32 Warning / Evacuation Buzzer</span>
          </label>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={form.soundAlertsEnabled}
              onChange={(e) => handleBool('soundAlertsEnabled', e.target.checked)}
            />
            <span>Show High-Priority Dashboard Alert Banners</span>
          </label>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={form.surgeAlertsEnabled}
              onChange={(e) => handleBool('surgeAlertsEnabled', e.target.checked)}
            />
            <span>Log Entry Surge Warnings Automatically</span>
          </label>

          <div className="form-field" style={{ marginTop: '1rem' }}>
            <label htmlFor="staleTimeoutSeconds">ESP32 Offline Detection Timeout (seconds)</label>
            <input
              id="staleTimeoutSeconds"
              type="number"
              min="5"
              max="120"
              value={form.staleTimeoutSeconds}
              onChange={(e) => handleNum('staleTimeoutSeconds', e.target.value)}
            />
          </div>
        </div>

        <div className="settings-actions">
          <button type="submit" className="btn btn-primary">
            <Save size={16} /> Save Configuration
          </button>
          <button type="button" className="btn btn-outline" onClick={handleReset}>
            <RotateCcw size={16} /> Reset to Defaults
          </button>
        </div>
      </form>
    </div>
  );
}
