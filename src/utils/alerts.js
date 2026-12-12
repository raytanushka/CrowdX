/**
 * Alert & Incident Management helpers.
 * Categories / Severities: Information, Warning, Critical, Emergency
 */

export const ALERT_SEVERITIES = ['Information', 'Warning', 'Critical', 'Emergency'];

let alertSequence = 100;

export function createAlert({
  type,
  description,
  severity = 'Information',
  timestamp = Date.now(),
  acknowledged = false,
  source = 'SYSTEM',
}) {
  alertSequence += 1;
  const d = new Date(timestamp);
  return {
    id: `alt-${timestamp}-${alertSequence}`,
    type,
    description,
    severity,
    timestamp,
    dateStr: d.toISOString().slice(0, 10), // YYYY-MM-DD for date filtering
    timeStr: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    acknowledged,
    source,
  };
}

/**
 * Filter alerts by severity/type, date (YYYY-MM-DD), and search query.
 */
export function filterAlerts(alerts = [], { severity = 'ALL', date = '', search = '' } = {}) {
  const q = search.trim().toLowerCase();
  return alerts.filter((alert) => {
    if (severity !== 'ALL' && alert.severity !== severity) return false;
    if (date && alert.dateStr !== date) return false;
    if (q) {
      const hay = `${alert.type} ${alert.description} ${alert.severity}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

/**
 * Generate initial realistic incident history for DEMO MODE.
 */
export function createInitialDemoAlerts() {
  const now = Date.now();
  return [
    createAlert({
      type: 'Normal conditions restored',
      description: 'System startup self-check completed. All 4 IR sensors, DHT11, MQ-2, MQ-135, Flame & LDR calibrated.',
      severity: 'Information',
      timestamp: now - 18 * 60 * 1000,
      acknowledged: true,
      source: 'DEMO',
    }),
    createAlert({
      type: 'Night lighting status check',
      description: 'LDR ambient light normal (Daylight mode). Automatic LED strip standing by.',
      severity: 'Information',
      timestamp: now - 11 * 60 * 1000,
      acknowledged: true,
      source: 'DEMO',
    }),
    createAlert({
      type: 'Gate 2 status verified',
      description: 'Entry Gate 1 & Gate 2 SG90 servos checked and locked OPEN for devotee flow.',
      severity: 'Information',
      timestamp: now - 4 * 60 * 1000,
      acknowledged: false,
      source: 'DEMO',
    }),
  ];
}
