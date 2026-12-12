import React from 'react';
import { Users, LogIn, LogOut, Clock, TrendingUp, Zap, Ban } from 'lucide-react';
import {
  calculateTimeToFull,
  detectEntrySurge,
  findPeakCrowd,
} from '../utils/calculations';
import {
  EntryExitComparisonChart,
  DensityHistoryChart,
  HourlyCrowdChart,
} from '../components/Charts';

export function CrowdAnalyticsPage({ mode, data, occupancyData, safety, settings }) {
  const isDemo = mode === 'DEMO';
  const timeToFull = calculateTimeToFull(
    settings.maxCapacity,
    occupancyData.occupancy,
    data.crowd.recentNetEntryRatePerMin
  );
  const surge = detectEntrySurge(
    data.crowd.recentEntryRatePerMin,
    settings.surgeEntriesPerMin
  );
  const peak = findPeakCrowd(data.crowdHistory);

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2>Crowd Analytics</h2>
          <p className="muted-sm">
            Real-time occupancy, IR entry/exit rates, surge detection, and time-to-full estimation.
          </p>
        </div>
        {isDemo && <span className="demo-badge">DEMO DATA</span>}
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid-6">
        <div className="card kpi-card">
          <div className="kpi-label">
            <Users size={15} /> Current Occupancy
          </div>
          <div className="kpi-val mono">
            {occupancyData.occupancy} <span className="kpi-sub">/ {settings.maxCapacity}</span>
          </div>
          <div className="kpi-foot">{safety.densityPercent}% Density ({safety.densityLevel})</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-label text-green">
            <LogIn size={15} /> Total Entries
          </div>
          <div className="kpi-val mono">{occupancyData.totalEntries}</div>
          <div className="kpi-foot">Rate: {data.crowd.recentEntryRatePerMin}/min</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-label text-orange">
            <LogOut size={15} /> Total Exits
          </div>
          <div className="kpi-val mono">{occupancyData.totalExits}</div>
          <div className="kpi-foot">Rate: {data.crowd.recentExitRatePerMin}/min</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-label">
            <TrendingUp size={15} /> Peak Crowd Time
          </div>
          <div className="kpi-val mono">{peak.occupancy}</div>
          <div className="kpi-foot">Recorded at {peak.label}</div>
        </div>

        <div className={`card kpi-card ${surge.isSurge ? 'card-warn-border' : ''}`}>
          <div className="kpi-label">
            <Zap size={15} /> Entry Surge Detection
          </div>
          <div className={`kpi-val ${surge.isSurge ? 'text-yellow' : 'text-green'}`}>
            {surge.isSurge ? 'SURGE DETECTED' : 'Normal Flow'}
          </div>
          <div className="kpi-foot">
            {surge.ratePerMin}/min (Limit: {surge.threshold}/min)
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-label">
            <Clock size={15} /> Est. Time to Full
          </div>
          <div className="kpi-val">{timeToFull.label}</div>
          <div className="kpi-foot">
            Net rate: {data.crowd.recentNetEntryRatePerMin > 0 ? `+${data.crowd.recentNetEntryRatePerMin}` : data.crowd.recentNetEntryRatePerMin}/min
          </div>
        </div>
      </div>

      {/* Formula & Rejected Entry Info */}
      <div className="analytics-info-strip">
        <div>
          <strong>Time-to-Full Formula:</strong>{' '}
          <code>(Max Capacity − Current Occupancy) / Recent Net Entry Rate</code> — Displayed only
          when net entry rate &gt; 0.
        </div>
        <div className="inline-icon">
          <Ban size={15} /> Rejected Entry Attempts:{' '}
          <strong className="mono">{data.crowd.rejectedEntries || 0}</strong>
        </div>
      </div>

      {/* Graphs Grid */}
      <div className="two-col-grid">
        <div className="card">
          <div className="card-header-row">
            <h3>Entry vs Exit Count Graph</h3>
            <span className="muted-sm">Recent intervals</span>
          </div>
          <EntryExitComparisonChart history={data.crowdHistory} />
        </div>

        <div className="card">
          <div className="card-header-row">
            <h3>Crowd Density History (%)</h3>
            <span className="muted-sm">
              Caution {settings.cautionThreshold}% • Danger {settings.dangerThreshold}%
            </span>
          </div>
          <DensityHistoryChart
            history={data.crowdHistory}
            cautionThreshold={settings.cautionThreshold}
            dangerThreshold={settings.dangerThreshold}
          />
        </div>
      </div>

      {/* Hourly Crowd Statistics */}
      <div className="two-col-grid">
        <div className="card">
          <div className="card-header-row">
            <h3>Hourly Crowd Statistics</h3>
            <span className="muted-sm">Entries, Exits &amp; Peak Occupancy</span>
          </div>
          <HourlyCrowdChart hourlyStats={data.hourlyStats} />
        </div>

        <div className="card">
          <div className="card-header-row">
            <h3>Hourly Breakdown Table</h3>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Hour</th>
                  <th>Entries</th>
                  <th>Exits</th>
                  <th>Avg Occ.</th>
                  <th>Peak Occ.</th>
                </tr>
              </thead>
              <tbody>
                {data.hourlyStats.map((row) => (
                  <tr key={row.hour}>
                    <td>{row.hour}</td>
                    <td className="mono text-green">{row.entries}</td>
                    <td className="mono text-orange">{row.exits}</td>
                    <td className="mono">{row.avgOccupancy}</td>
                    <td className="mono">
                      <strong>{row.peakOccupancy}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
