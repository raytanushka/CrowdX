import React, { useState } from 'react';
import { Check, CheckCheck, Filter, Search } from 'lucide-react';
import { ALERT_SEVERITIES, filterAlerts } from '../utils/alerts';

export function AlertsPage({
  mode,
  alerts = [],
  onAcknowledge,
  onAcknowledgeAll,
}) {
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [search, setSearch] = useState('');

  const filtered = filterAlerts(alerts, {
    severity: severityFilter,
    date: dateFilter,
    search,
  });

  const counts = ALERT_SEVERITIES.reduce((acc, sev) => {
    acc[sev] = alerts.filter((a) => a.severity === sev).length;
    return acc;
  }, {});

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2>Alerts &amp; Incident History</h2>
          <p className="muted-sm">
            Central incident log for crowd thresholds, entry surges, gas/flame hazards, and evacuations.
          </p>
        </div>
        <div className="header-actions">
          {mode === 'DEMO' && <span className="demo-badge">DEMO DATA</span>}
          <button type="button" className="btn btn-outline" onClick={onAcknowledgeAll}>
            <CheckCheck size={16} /> Acknowledge All
          </button>
        </div>
      </div>

      {/* Category Summary Chips */}
      <div className="kpi-grid-4">
        {ALERT_SEVERITIES.map((sev) => (
          <button
            key={sev}
            type="button"
            className={`card sev-summary-card sev-${sev.toLowerCase()} ${
              severityFilter === sev ? 'selected' : ''
            }`}
            onClick={() => setSeverityFilter(severityFilter === sev ? 'ALL' : sev)}
          >
            <div className="kpi-label">{sev}</div>
            <div className="kpi-val mono">{counts[sev] || 0}</div>
          </button>
        ))}
      </div>

      {/* Filters Toolbar */}
      <div className="card filters-bar">
        <div className="filter-group">
          <Filter size={15} />
          <label htmlFor="sev-select">Alert Type / Severity</label>
          <select
            id="sev-select"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
          >
            <option value="ALL">All Categories</option>
            {ALERT_SEVERITIES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="date-filter">Date</label>
          <input
            id="date-filter"
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />
          {dateFilter && (
            <button type="button" className="link-btn" onClick={() => setDateFilter('')}>
              Clear
            </button>
          )}
        </div>

        <div className="filter-group search-group">
          <Search size={15} />
          <input
            type="text"
            placeholder="Search alert description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Alerts Table */}
      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date &amp; Time</th>
                <th>Alert Type</th>
                <th>Description</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((alert) => (
                <tr key={alert.id} className={alert.acknowledged ? 'row-ack' : ''}>
                  <td className="mono nowrap">
                    <div>{alert.dateStr}</div>
                    <small className="muted-xs">{alert.timeStr}</small>
                  </td>
                  <td>
                    <strong>{alert.type}</strong>
                  </td>
                  <td>{alert.description}</td>
                  <td>
                    <span className={`sev-chip ${alert.severity.toLowerCase()}`}>
                      {alert.severity}
                    </span>
                  </td>
                  <td>
                    {alert.acknowledged ? (
                      <span className="ack-badge yes">Acknowledged</span>
                    ) : (
                      <span className="ack-badge no">Pending</span>
                    )}
                  </td>
                  <td>
                    {!alert.acknowledged && (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline"
                        onClick={() => onAcknowledge(alert.id)}
                      >
                        <Check size={14} /> Acknowledge
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="empty-cell">
                    No alerts match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
