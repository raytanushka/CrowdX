
import React from 'react';
import { Cpu, Cable, Activity, Wifi, WifiOff } from 'lucide-react';

export function ArduinoSensorPanel({
  connected,
  connecting,
  error,
  readings,
  onConnect,
  onDisconnect,
}) {
  const sensorCards = [
    {
      title: 'MQ-135',
      description: 'Air Quality Indicator',
      value: readings.mq135,
    },
    {
      title: 'MQ-2',
      description: 'Smoke & Gas Indicator',
      value: readings.mq2,
    },
  ];

  const lastUpdated = readings.lastUpdated
    ? new Date(readings.lastUpdated).toLocaleTimeString()
    : 'Waiting for data';

  return (
    <div className="page-stack">
      <div className="card">
        <div className="card-header-row">
          <div>
            <h3 className="inline-icon">
              <Cpu size={19} /> Arduino Uno — Additional Sensors
            </h3>
            <p className="muted-sm">
              Direct USB serial connection · COM3 · 9600 baud
            </p>
          </div>

          <span className={`sensor-state-badge ${connected ? 'normal' : 'warning'}`}>
            {connected ? 'CONNECTED' : connecting ? 'CONNECTING' : 'DISCONNECTED'}
          </span>
        </div>

        <div className="inline-icon" style={{ gap: 8, marginTop: 14 }}>
          {connected ? <Wifi size={17} /> : <WifiOff size={17} />}
          <span className="muted-sm">
            {connected
              ? 'Arduino serial stream active'
              : 'Connect Arduino to receive live sensor readings'}
          </span>
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
          {!connected ? (
            <button
              className="btn btn-primary"
              onClick={onConnect}
              disabled={connecting}
            >
              <Cable size={16} />
              {connecting ? 'Connecting...' : 'Connect Arduino'}
            </button>
          ) : (
            <button
              className="btn btn-secondary"
              onClick={onDisconnect}
            >
              Disconnect Arduino
            </button>
          )}
        </div>

        {error && (
          <p className="text-red muted-sm" style={{ marginTop: 12 }}>
            {error}
          </p>
        )}
      </div>

      <div className="sensor-cards-grid">
        {sensorCards.map((sensor) => (
          <div className="card sensor-detail-card" key={sensor.title}>
            <div className="sensor-title-group">
              <div className="sensor-icon-circle">
                <Activity size={21} />
              </div>
              <div>
                <h3>{sensor.title}</h3>
                <p className="muted-sm">{sensor.description}</p>
              </div>
            </div>

            <div className="sensor-detail-reading mono">
              {sensor.value === null ? '--' : sensor.value}
            </div>

            <div className="prototype-disclaimer">
              Raw prototype sensor reading — not a certified measurement.
            </div>

            <div className="sensor-detail-footer">
              <span className="muted-sm">
                {sensor.value === null ? 'No reading yet' : 'Live reading'}
              </span>
              <span className="muted-xs">
                {lastUpdated}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
