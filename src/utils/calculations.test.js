import { describe, it, expect } from 'vitest';
import {
  DEFAULT_SETTINGS,
  calculateOccupancy,
  calculateDensityPercent,
  getDensityLevel,
  evaluateSafetyState,
  calculateTimeToFull,
  isDeviceStale,
} from './calculations';
import { createInitialDemoState, applyDemoScenario } from '../demo/demoEngine';
import { filterAlerts, createAlert } from './alerts';

describe('Crowd counting and density thresholds', () => {
  it('prevents occupancy from going negative or exceeding max capacity', () => {
    expect(calculateOccupancy(50, 80, 600).occupancy).toBe(0);
    expect(calculateOccupancy(850, 100, 600).occupancy).toBe(600);
    expect(calculateOccupancy(520, 100, 600).occupancy).toBe(420);
  });

  it('classifies <60% NORMAL, 60-85% CAUTION, >85% DANGER', () => {
    expect(getDensityLevel(59.9, 60, 85)).toBe('NORMAL');
    expect(getDensityLevel(60.0, 60, 85)).toBe('CAUTION');
    expect(getDensityLevel(85.0, 60, 85)).toBe('CAUTION');
    expect(getDensityLevel(85.1, 60, 85)).toBe('DANGER');
    expect(calculateDensityPercent(420, 600)).toBe(70);
  });
});

describe('Safety & Emergency Override Priority', () => {
  const safeEnv = {
    temperature: 29,
    humidity: 60,
    mq2Value: 150,
    mq135Value: 200,
    flameDetected: false,
  };

  it('closes Entry Gate 1 and keeps Exit Gate 2 OPEN when density > 85%', () => {
    const res = evaluateSafetyState({
      occupancy: 540, // 90%
      maxCapacity: 600,
      environment: safeEnv,
      settings: DEFAULT_SETTINGS,
    });
    expect(res.systemStatus).toBe('DANGER');
    expect(res.crowdDanger).toBe(true);
    expect(res.gate1Status).toBe('CLOSED');
    expect(res.gate2Status).toBe('OPEN');
    expect(res.buzzerActive).toBe(true);
  });

  it('overrides Crowd Danger and forces ALL gates OPEN on Fire Emergency', () => {
    const res = evaluateSafetyState({
      occupancy: 560, // 93.3% (would otherwise close Gate 1)
      maxCapacity: 600,
      environment: { ...safeEnv, flameDetected: true },
      settings: DEFAULT_SETTINGS,
      demoGateOverrides: { gate1: 'CLOSED', gate2: 'CLOSED' }, // even manual override is overridden!
    });
    expect(res.systemStatus).toBe('EVACUATE');
    expect(res.emergencyEvacuation).toBe(true);
    expect(res.gate1Status).toBe('OPEN');
    expect(res.gate2Status).toBe('OPEN');
    expect(res.buzzerActive).toBe(true);
  });
});

describe('Time-to-full formula and Offline Detection', () => {
  it('computes (Max - Occ) / Net Rate only when rate > 0', () => {
    expect(calculateTimeToFull(600, 420, 0).label).toBe('Not increasing');
    expect(calculateTimeToFull(600, 420, -5).label).toBe('Not increasing');
    const pos = calculateTimeToFull(600, 420, 15);
    expect(pos.isIncreasing).toBe(true);
    expect(pos.minutes).toBe(12);
    expect(pos.label).toBe('~12 min');
  });

  it('detects stale / offline ESP32 heartbeat correctly', () => {
    const now = 100000;
    expect(isDeviceStale(null, now, 15)).toBe(true);
    expect(isDeviceStale(90000, now, 15)).toBe(false);
    expect(isDeviceStale(80000, now, 15)).toBe(true);
  });
});

describe('Demo simulation scenarios & Alert filtering', () => {
  it('supports all required simulation triggers cleanly', () => {
    let state = createInitialDemoState(DEFAULT_SETTINGS);

    state = applyDemoScenario(state, 'caution', DEFAULT_SETTINGS);
    expect(state.scenario).toBe('caution');

    state = applyDemoScenario(state, 'danger', DEFAULT_SETTINGS);
    const occDanger = calculateOccupancy(state.crowd.totalEntries, state.crowd.totalExits, 600).occupancy;
    expect(calculateDensityPercent(occDanger, 600)).toBeGreaterThan(85);

    state = applyDemoScenario(state, 'fire_emergency', DEFAULT_SETTINGS);
    expect(state.environment.flameDetected).toBe(true);
    expect(state.manualEvacuation).toBe(true);

    state = applyDemoScenario(state, 'night_mode', DEFAULT_SETTINGS);
    expect(state.lighting.isDark).toBe(true);
    expect(state.lighting.lightsOn).toBe(true);

    state = applyDemoScenario(state, 'normal', DEFAULT_SETTINGS);
    expect(state.environment.flameDetected).toBe(false);
    expect(state.manualEvacuation).toBe(false);
  });

  it('filters alerts by severity and date', () => {
    const a1 = createAlert({ type: 'Flame detected', description: 'Fire', severity: 'Emergency', timestamp: Date.UTC(2026, 9, 12, 10, 0) });
    const a2 = createAlert({ type: 'Crowd caution', description: '65%', severity: 'Warning', timestamp: Date.UTC(2026, 9, 13, 10, 0) });
    const filtered = filterAlerts([a1, a2], { severity: 'Emergency', date: '2026-10-12' });
    expect(filtered).toHaveLength(1);
    expect(filtered[0].type).toBe('Flame detected');
  });
});
