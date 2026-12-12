import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Filler,
  Tooltip,
  Legend
);

const BASE_GRID_COLOR = 'rgba(148, 163, 184, 0.12)';
const BASE_TICK_COLOR = '#94a3b8';

/**
 * Semi-circular Crowd Density Gauge (Green < 60%, Yellow 60-85%, Red > 85%).
 * Flashes red in Emergency Evacuation mode.
 */
export function CrowdDensityGauge({
  densityPercent = 0,
  cautionThreshold = 60,
  dangerThreshold = 85,
  emergencyEvacuation = false,
}) {
  const clamped = Math.max(0, Math.min(100, Number(densityPercent) || 0));
  const radius = 78;
  const cx = 100;
  const cy = 92;
  const circumference = Math.PI * radius;
  const progressOffset = circumference - (clamped / 100) * circumference;

  let zoneColor = '#22c55e'; // Green
  let zoneLabel = 'NORMAL';
  if (emergencyEvacuation) {
    zoneColor = '#ef4444';
    zoneLabel = 'EVACUATE';
  } else if (clamped > dangerThreshold) {
    zoneColor = '#ef4444';
    zoneLabel = 'DANGER';
  } else if (clamped >= cautionThreshold) {
    zoneColor = '#f59e0b';
    zoneLabel = 'CAUTION';
  }

  return (
    <div className={`gauge-wrap ${emergencyEvacuation ? 'gauge-flash-red' : ''}`}>
      <svg viewBox="0 0 200 112" className="gauge-svg" aria-label={`Crowd density ${clamped}%`}>
        <defs>
          <linearGradient id="gaugeTrackGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#22c55e" />
            <stop offset={`${cautionThreshold}%`} stopColor="#22c55e" />
            <stop offset={`${cautionThreshold + 5}%`} stopColor="#f59e0b" />
            <stop offset={`${dangerThreshold}%`} stopColor="#f59e0b" />
            <stop offset={`${Math.min(100, dangerThreshold + 4)}%`} stopColor="#ef4444" />
            <stop offset="100%" stopColor="#ef4444" />
          </linearGradient>
        </defs>

        {/* Background full spectrum track (dimmed) */}
        <path
          d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
          fill="none"
          stroke="url(#gaugeTrackGrad)"
          strokeOpacity="0.22"
          strokeWidth="15"
          strokeLinecap="round"
        />

        {/* Active arc */}
        <path
          d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
          fill="none"
          stroke={zoneColor}
          strokeWidth="15"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={progressOffset}
          style={{
            transition: 'stroke-dashoffset 0.6s ease, stroke 0.35s ease',
            filter: `drop-shadow(0 0 8px ${zoneColor}88)`,
          }}
        />

        {/* Center Readout */}
        <text
          x={cx}
          y="74"
          textAnchor="middle"
          fill="#f8fafc"
          fontSize="26"
          fontWeight="800"
          fontFamily="JetBrains Mono, monospace"
        >
          {Math.round(clamped)}%
        </text>
        <text
          x={cx}
          y="94"
          textAnchor="middle"
          fill={zoneColor}
          fontSize="11"
          fontWeight="700"
          letterSpacing="1.2"
        >
          {zoneLabel} DENSITY
        </text>
      </svg>
      <div className="gauge-legend">
        <span className="legend-dot green">&lt;{cautionThreshold}% Safe</span>
        <span className="legend-dot yellow">
          {cautionThreshold}–{dangerThreshold}% Caution
        </span>
        <span className="legend-dot red">&gt;{dangerThreshold}% Danger</span>
      </div>
    </div>
  );
}

/**
 * Crowd Trend Line Chart with red dashed Capacity threshold line.
 */
export function CrowdTrendChart({ history = [], maxCapacity = 600 }) {
  const labels = history.map((p) => p.label);
  const dataPoints = history.map((p) => p.occupancy);
  const capacityLine = history.map(() => maxCapacity);

  const data = {
    labels,
    datasets: [
      {
        label: 'Crowd Occupancy',
        data: dataPoints,
        borderColor: '#38bdf8',
        backgroundColor: 'rgba(56, 189, 248, 0.18)',
        fill: true,
        tension: 0.35,
        pointRadius: 3,
        pointHoverRadius: 5,
        borderWidth: 2.5,
      },
      {
        label: `Capacity (${maxCapacity})`,
        data: capacityLine,
        borderColor: '#ef4444',
        borderDash: [6, 5],
        borderWidth: 1.8,
        pointRadius: 0,
        fill: false,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 300 },
    plugins: {
      legend: {
        labels: { color: '#cbd5e1', boxWidth: 12, font: { size: 11 } },
      },
    },
    scales: {
      x: {
        ticks: { color: BASE_TICK_COLOR, maxTicksLimit: 7, font: { size: 10 } },
        grid: { color: BASE_GRID_COLOR },
      },
      y: {
        beginAtZero: true,
        suggestedMax: Math.round(maxCapacity * 1.1),
        ticks: { color: BASE_TICK_COLOR, font: { size: 11 } },
        grid: { color: BASE_GRID_COLOR },
      },
    },
  };

  return (
    <div className="chart-container">
      <Line data={data} options={options} />
    </div>
  );
}

/**
 * Entry vs Exit Graph for Crowd Analytics page.
 */
export function EntryExitComparisonChart({ history = [] }) {
  const labels = history.map((p) => p.label);

  const data = {
    labels,
    datasets: [
      {
        label: 'Entries (per interval)',
        data: history.map((p) => p.entries ?? 0),
        borderColor: '#22c55e',
        backgroundColor: 'rgba(34, 197, 94, 0.2)',
        fill: true,
        tension: 0.35,
        borderWidth: 2,
      },
      {
        label: 'Exits (per interval)',
        data: history.map((p) => p.exits ?? 0),
        borderColor: '#f97316',
        backgroundColor: 'rgba(249, 115, 22, 0.16)',
        fill: true,
        tension: 0.35,
        borderWidth: 2,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 300 },
    plugins: {
      legend: { labels: { color: '#cbd5e1', boxWidth: 12, font: { size: 11 } } },
    },
    scales: {
      x: {
        ticks: { color: BASE_TICK_COLOR, maxTicksLimit: 7, font: { size: 10 } },
        grid: { color: BASE_GRID_COLOR },
      },
      y: {
        beginAtZero: true,
        ticks: { color: BASE_TICK_COLOR, font: { size: 11 } },
        grid: { color: BASE_GRID_COLOR },
      },
    },
  };

  return (
    <div className="chart-container">
      <Line data={data} options={options} />
    </div>
  );
}

/**
 * Crowd Density (%) History Chart.
 */
export function DensityHistoryChart({ history = [], cautionThreshold = 60, dangerThreshold = 85 }) {
  const labels = history.map((p) => p.label);
  const data = {
    labels,
    datasets: [
      {
        label: 'Density %',
        data: history.map((p) => p.density ?? 0),
        borderColor: '#a855f7',
        backgroundColor: 'rgba(168, 85, 247, 0.18)',
        fill: true,
        tension: 0.3,
        borderWidth: 2.2,
      },
      {
        label: `Caution (${cautionThreshold}%)`,
        data: history.map(() => cautionThreshold),
        borderColor: '#f59e0b',
        borderDash: [5, 4],
        borderWidth: 1.5,
        pointRadius: 0,
      },
      {
        label: `Danger (${dangerThreshold}%)`,
        data: history.map(() => dangerThreshold),
        borderColor: '#ef4444',
        borderDash: [5, 4],
        borderWidth: 1.5,
        pointRadius: 0,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 300 },
    plugins: {
      legend: { labels: { color: '#cbd5e1', boxWidth: 12, font: { size: 11 } } },
    },
    scales: {
      x: {
        ticks: { color: BASE_TICK_COLOR, maxTicksLimit: 7, font: { size: 10 } },
        grid: { color: BASE_GRID_COLOR },
      },
      y: {
        min: 0,
        max: 105,
        ticks: { color: BASE_TICK_COLOR, callback: (v) => `${v}%` },
        grid: { color: BASE_GRID_COLOR },
      },
    },
  };

  return (
    <div className="chart-container">
      <Line data={data} options={options} />
    </div>
  );
}

/**
 * Hourly Crowd Statistics Bar Chart.
 */
export function HourlyCrowdChart({ hourlyStats = [] }) {
  const data = {
    labels: hourlyStats.map((h) => h.hour),
    datasets: [
      {
        label: 'Total Entries',
        data: hourlyStats.map((h) => h.entries),
        backgroundColor: 'rgba(56, 189, 248, 0.72)',
        borderRadius: 6,
      },
      {
        label: 'Total Exits',
        data: hourlyStats.map((h) => h.exits),
        backgroundColor: 'rgba(249, 115, 22, 0.65)',
        borderRadius: 6,
      },
      {
        label: 'Peak Occupancy',
        data: hourlyStats.map((h) => h.peakOccupancy),
        backgroundColor: 'rgba(168, 85, 247, 0.65)',
        borderRadius: 6,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { labels: { color: '#cbd5e1', boxWidth: 12, font: { size: 11 } } },
    },
    scales: {
      x: {
        ticks: { color: BASE_TICK_COLOR, font: { size: 11 } },
        grid: { color: BASE_GRID_COLOR },
      },
      y: {
        beginAtZero: true,
        ticks: { color: BASE_TICK_COLOR, font: { size: 11 } },
        grid: { color: BASE_GRID_COLOR },
      },
    },
  };

  return (
    <div className="chart-container">
      <Bar data={data} options={options} />
    </div>
  );
}

/**
 * Environment Sensor Trend Chart (Temp, MQ-2, MQ-135 indicative).
 */
export function EnvironmentTrendChart({ history = [] }) {
  const labels = history.map((p) => p.label);
  const data = {
    labels,
    datasets: [
      {
        label: 'MQ-2 Smoke/Gas (Indicative)',
        data: history.map((p) => p.mq2Value ?? 0),
        borderColor: '#fb923c',
        backgroundColor: 'rgba(251, 146, 60, 0.14)',
        tension: 0.35,
        yAxisID: 'y',
      },
      {
        label: 'MQ-135 Air Quality (Indicative)',
        data: history.map((p) => p.mq135Value ?? 0),
        borderColor: '#38bdf8',
        backgroundColor: 'rgba(56, 189, 248, 0.12)',
        tension: 0.35,
        yAxisID: 'y',
      },
      {
        label: 'Temperature (°C)',
        data: history.map((p) => p.temperature ?? 0),
        borderColor: '#f43f5e',
        borderDash: [4, 3],
        tension: 0.35,
        yAxisID: 'y1',
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { labels: { color: '#cbd5e1', boxWidth: 12, font: { size: 11 } } },
    },
    scales: {
      x: {
        ticks: { color: BASE_TICK_COLOR, maxTicksLimit: 7, font: { size: 10 } },
        grid: { color: BASE_GRID_COLOR },
      },
      y: {
        type: 'linear',
        position: 'left',
        beginAtZero: true,
        ticks: { color: BASE_TICK_COLOR },
        grid: { color: BASE_GRID_COLOR },
      },
      y1: {
        type: 'linear',
        position: 'right',
        min: 15,
        max: 65,
        ticks: { color: '#fda4af', callback: (v) => `${v}°C` },
        grid: { drawOnChartArea: false },
      },
    },
  };

  return (
    <div className="chart-container">
      <Line data={data} options={options} />
    </div>
  );
}
