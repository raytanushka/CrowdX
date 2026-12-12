import {
  DEFAULT_SETTINGS,
  calculateOccupancy,
  evaluateSafetyState,
  detectEntrySurge,
} from '../utils/calculations';
import { createAlert, createInitialDemoAlerts } from '../utils/alerts';

function formatShortTime(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function buildInitialHistory(now, maxCapacity) {
  const points = [];
  let occ = Math.round(maxCapacity * 0.22);
  let entries = occ + 90;
  let exits = 90;

  for (let i = 11; i >= 0; i -= 1) {
    const ts = now - i * 5 * 60 * 1000;
    const deltaIn = 18 + Math.round(Math.sin(i * 0.7) * 6 + 6);
    const deltaOut = 9 + Math.round(Math.cos(i * 0.5) * 4 + 4);
    entries += deltaIn;
    exits += deltaOut;
    occ = Math.max(20, Math.min(Math.round(maxCapacity * 0.55), entries - exits));
    points.push({
      timestamp: ts,
      label: formatShortTime(ts),
      occupancy: occ,
      entries: deltaIn,
      exits: deltaOut,
      density: Math.round((occ / maxCapacity) * 1000) / 10,
      temperature: Math.round((28.4 + Math.sin(i * 0.4) * 0.8) * 10) / 10,
      mq2Value: Math.round(145 + Math.cos(i * 0.6) * 18),
      mq135Value: Math.round(195 + Math.sin(i * 0.8) * 22),
    });
  }
  return { points, entries, exits };
}

function buildInitialHourlyStats(maxCapacity) {
  const hours = ['05 PM', '06 PM', '07 PM', '08 PM', '09 PM', '10 PM'];
  const factors = [0.18, 0.31, 0.48, 0.64, 0.56, 0.45];
  return hours.map((hour, idx) => {
    const avgOcc = Math.round(maxCapacity * factors[idx]);
    return {
      hour,
      entries: 110 + idx * 38,
      exits: 70 + idx * 29,
      avgOccupancy: avgOcc,
      peakOccupancy: Math.min(maxCapacity, avgOcc + 42),
    };
  });
}

/**
 * Create a clean baseline state for DEMO MODE.
 */
export function createInitialDemoState(settings = DEFAULT_SETTINGS) {
  const now = Date.now();
  const { points, entries, exits } = buildInitialHistory(now, settings.maxCapacity);
  const lastPoint = points[points.length - 1];

  return {
    mode: 'DEMO',
    scenario: 'normal',
    lastUpdated: now,
    esp32Connected: true,
    wifiRssi: -54,
    crowd: {
      totalEntries: entries,
      totalExits: exits,
      rejectedEntries: 0,
      recentEntryRatePerMin: 12,
      recentExitRatePerMin: 8,
      recentNetEntryRatePerMin: 4,
      irSensors: {
        gate1OutsideA: false,
        gate1InsideB: false,
        gate2OutsideA: false,
        gate2InsideB: false,
        lastDirection: 'Gate 1: A → B (ENTRY)',
      },
    },
    environment: {
      temperature: lastPoint.temperature,
      humidity: 62,
      mq2Value: lastPoint.mq2Value,
      mq135Value: lastPoint.mq135Value,
      flameDetected: false,
      sensorsConnected: {
        mq135: true,
        mq2: true,
        flame: true,
        dht11: true,
      },
    },
    lighting: {
      ldrValue: 680, // Daylight
      isDark: false,
      autoLighting: true,
      lightsOn: false,
      ledStripStatus: 'STANDBY (Daylight)',
      ledMode: 'Warm Festival Standby',
    },
    manualEvacuation: false,
    demoGateOverrides: null,
    gateHistory: [
      {
        id: 'gh-1',
        time: formatShortTime(now - 600000),
        gate: 'Gate 1 & Gate 2',
        action: 'OPEN',
        reason: 'Evening darshan session started — Automatic mode active',
      },
    ],
    crowdHistory: points,
    hourlyStats: buildInitialHourlyStats(settings.maxCapacity),
    alerts: createInitialDemoAlerts(),
  };
}

/**
 * Advance DEMO simulation by one tick (called every ~2.5s).
 */
export function tickDemoState(prev, settings = DEFAULT_SETTINGS) {
  const now = Date.now();
  const occData = calculateOccupancy(
    prev.crowd.totalEntries,
    prev.crowd.totalExits,
    settings.maxCapacity
  );
  const safety = evaluateSafetyState({
    occupancy: occData.occupancy,
    maxCapacity: settings.maxCapacity,
    environment: prev.environment,
    settings,
    manualEvacuation: prev.manualEvacuation,
    demoGateOverrides: prev.demoGateOverrides,
  });

  // Simulate realistic IR sensor activity depending on scenario
  let entryDelta = 0;
  let exitDelta = 0;
  let rejectedDelta = 0;
  let lastDir = prev.crowd.irSensors.lastDirection;

  if (prev.scenario === 'fire_emergency' || safety.emergencyEvacuation) {
    // People evacuate rapidly through open gates
    entryDelta = 0;
    exitDelta = occData.occupancy > 15 ? Math.floor(Math.random() * 14) + 10 : Math.min(occData.occupancy, 5);
    lastDir = 'EVACUATION: B → A (RAPID EXIT)';
  } else if (safety.gate1Status === 'CLOSED') {
    // Entry Gate 1 is closed (Crowd Danger); new entries rejected, exits continue
    rejectedDelta = Math.floor(Math.random() * 4) + 1;
    exitDelta = occData.occupancy > 0 ? Math.floor(Math.random() * 5) + 2 : 0;
    lastDir = 'Gate 1 CLOSED — Entry blocked, Gate 2 Exit active';
  } else {
    entryDelta = Math.floor(Math.random() * 5) + 1;
    exitDelta = occData.occupancy > 25 ? Math.floor(Math.random() * 4) : 0;
    if (prev.scenario === 'caution') {
      entryDelta = Math.floor(Math.random() * 3) + 1;
      exitDelta = Math.floor(Math.random() * 3) + 1;
    }
    lastDir = entryDelta >= exitDelta ? 'Gate 1: A → B (ENTRY)' : 'Gate 2: B → A (EXIT)';
  }

  const nextEntries = prev.crowd.totalEntries + entryDelta;
  const nextExits = Math.min(nextEntries, prev.crowd.totalExits + exitDelta);
  const nextOcc = calculateOccupancy(nextEntries, nextExits, settings.maxCapacity).occupancy;

  // Estimate smoothed rates per minute (tick is ~2.5s = 24 ticks/min; scaled for readable demo)
  const instEntryRate = entryDelta * 4;
  const instExitRate = exitDelta * 4;
  const recentEntryRatePerMin = Math.round((prev.crowd.recentEntryRatePerMin * 0.65 + instEntryRate * 0.35) * 10) / 10;
  const recentExitRatePerMin = Math.round((prev.crowd.recentExitRatePerMin * 0.65 + instExitRate * 0.35) * 10) / 10;
  const recentNetEntryRatePerMin = Math.round((recentEntryRatePerMin - recentExitRatePerMin) * 10) / 10;

  // Subtle environment drift
  const tempJitter = (Math.random() - 0.5) * 0.4;
  const gasJitter = Math.round((Math.random() - 0.5) * 14);
  const nextTemp = Math.round(Math.max(22, Math.min(58, prev.environment.temperature + tempJitter)) * 10) / 10;
  const nextMq2 = Math.max(90, Math.min(990, prev.environment.mq2Value + gasJitter));
  const nextMq135 = Math.max(110, Math.min(990, prev.environment.mq135Value + gasJitter));

  const nextEnv = {
    ...prev.environment,
    temperature: nextTemp,
    mq2Value: nextMq2,
    mq135Value: nextMq135,
  };

  const nextSafety = evaluateSafetyState({
    occupancy: nextOcc,
    maxCapacity: settings.maxCapacity,
    environment: nextEnv,
    settings,
    manualEvacuation: prev.manualEvacuation,
    demoGateOverrides: prev.demoGateOverrides,
  });

  // Update LED strip status based on lighting + emergency
  let ledStripStatus = prev.lighting.isDark ? 'ON — Warm Festival Glow' : 'STANDBY (Daylight)';
  let lightsOn = prev.lighting.isDark;
  if (nextSafety.emergencyEvacuation) {
    ledStripStatus = 'EMERGENCY STROBE (RED)';
    lightsOn = true;
  }

  const newPoint = {
    timestamp: now,
    label: new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    occupancy: nextOcc,
    entries: entryDelta,
    exits: exitDelta,
    density: nextSafety.densityPercent,
    temperature: nextTemp,
    mq2Value: nextMq2,
    mq135Value: nextMq135,
  };

  const updatedHistory = [...prev.crowdHistory.slice(-19), newPoint];

  // Check for surge alert transition
  const surgeCheck = detectEntrySurge(recentEntryRatePerMin, settings.surgeEntriesPerMin);
  let nextAlerts = prev.alerts;
  if (surgeCheck.isSurge && (!prev._lastSurgeNotifiedAt || now - prev._lastSurgeNotifiedAt > 30000)) {
    nextAlerts = [
      createAlert({
        type: 'Unusual entry surge detected',
        description: `Entry rate spiked to ${surgeCheck.ratePerMin} people/min (threshold: ${settings.surgeEntriesPerMin}/min).`,
        severity: 'Warning',
        timestamp: now,
        source: 'DEMO',
      }),
      ...nextAlerts,
    ];
  }

  return {
    ...prev,
    lastUpdated: now,
    _lastSurgeNotifiedAt: surgeCheck.isSurge ? now : prev._lastSurgeNotifiedAt,
    crowd: {
      ...prev.crowd,
      totalEntries: nextEntries,
      totalExits: nextExits,
      rejectedEntries: prev.crowd.rejectedEntries + rejectedDelta,
      recentEntryRatePerMin,
      recentExitRatePerMin,
      recentNetEntryRatePerMin,
      irSensors: {
        gate1OutsideA: entryDelta > 0,
        gate1InsideB: entryDelta > 0,
        gate2OutsideA: exitDelta > 0,
        gate2InsideB: exitDelta > 0,
        lastDirection: lastDir,
      },
    },
    environment: nextEnv,
    lighting: {
      ...prev.lighting,
      lightsOn,
      ledStripStatus,
    },
    crowdHistory: updatedHistory,
    alerts: nextAlerts.slice(0, 60),
  };
}

/**
 * Trigger one of the 8 required DEMO simulation scenarios + manual gate/evac tests.
 */
export function applyDemoScenario(prev, action, settings = DEFAULT_SETTINGS, payload = null) {
  const now = Date.now();
  const cap = settings.maxCapacity;
  const timeLabel = formatShortTime(now);

  if (action === 'reset') {
    const fresh = createInitialDemoState(settings);
    fresh.alerts = [
      createAlert({
        type: 'Simulation reset',
        description: 'Demo simulation reset to baseline safe parameters.',
        severity: 'Information',
        timestamp: now,
        source: 'DEMO',
      }),
      ...fresh.alerts,
    ];
    return fresh;
  }

  if (action === 'normal') {
    const targetOcc = Math.round(cap * 0.42);
    const totalExits = prev.crowd.totalExits;
    const totalEntries = totalExits + targetOcc;
    return {
      ...prev,
      scenario: 'normal',
      lastUpdated: now,
      manualEvacuation: false,
      demoGateOverrides: null,
      crowd: {
        ...prev.crowd,
        totalEntries,
        recentEntryRatePerMin: 11,
        recentExitRatePerMin: 9,
        recentNetEntryRatePerMin: 2,
      },
      environment: {
        ...prev.environment,
        temperature: 29.2,
        humidity: 60,
        mq2Value: 150,
        mq135Value: 195,
        flameDetected: false,
      },
      lighting: {
        ...prev.lighting,
        ledStripStatus: prev.lighting.isDark ? 'ON — Warm Festival Glow' : 'STANDBY (Daylight)',
        lightsOn: prev.lighting.isDark,
      },
      gateHistory: [
        {
          id: `gh-${now}`,
          time: timeLabel,
          gate: 'Gate 1 & Gate 2',
          action: 'OPEN',
          reason: 'Normal conditions restored — Automatic crowd control active',
        },
        ...prev.gateHistory,
      ].slice(0, 25),
      alerts: [
        createAlert({
          type: 'Normal conditions restored',
          description: 'Crowd density, gas/smoke sensors, and temperature returned to safe levels.',
          severity: 'Information',
          timestamp: now,
          source: 'DEMO',
        }),
        ...prev.alerts,
      ].slice(0, 60),
    };
  }

  if (action === 'increase_crowd') {
    const currentOcc = calculateOccupancy(prev.crowd.totalEntries, prev.crowd.totalExits, cap).occupancy;
    const safetyNow = evaluateSafetyState({
      occupancy: currentOcc,
      maxCapacity: cap,
      environment: prev.environment,
      settings,
      manualEvacuation: prev.manualEvacuation,
    });

    if (safetyNow.gate1Status === 'CLOSED') {
      return {
        ...prev,
        lastUpdated: now,
        crowd: {
          ...prev.crowd,
          rejectedEntries: prev.crowd.rejectedEntries + 25,
        },
        alerts: [
          createAlert({
            type: 'Entry rejected (Gate 1 Closed)',
            description: '25 attempted entries blocked because crowd density exceeds safe danger limit.',
            severity: 'Critical',
            timestamp: now,
            source: 'DEMO',
          }),
          ...prev.alerts,
        ].slice(0, 60),
      };
    }

    const boost = Math.max(25, Math.round(cap * 0.08));
    const nextEntries = prev.crowd.totalEntries + boost;
    const nextOcc = calculateOccupancy(nextEntries, prev.crowd.totalExits, cap).occupancy;
    const nextSafety = evaluateSafetyState({
      occupancy: nextOcc,
      maxCapacity: cap,
      environment: prev.environment,
      settings,
      manualEvacuation: prev.manualEvacuation,
    });

    const newAlerts = [...prev.alerts];
    const newGateHistory = [...prev.gateHistory];
    if (nextSafety.densityLevel === 'DANGER' && safetyNow.densityLevel !== 'DANGER') {
      newAlerts.unshift(
        createAlert({
          type: 'Crowd density exceeded safe threshold',
          description: `Occupancy reached ${nextOcc}/${cap} (${nextSafety.densityPercent}%). Entry Gate 1 automatically closed.`,
          severity: 'Critical',
          timestamp: now,
          source: 'DEMO',
        })
      );
      newGateHistory.unshift({
        id: `gh-${now}`,
        time: timeLabel,
        gate: 'Entry Gate 1',
        action: 'CLOSED',
        reason: `Crowd density ${nextSafety.densityPercent}% > ${settings.dangerThreshold}%`,
      });
    } else if (nextSafety.densityLevel === 'CAUTION' && safetyNow.densityLevel === 'NORMAL') {
      newAlerts.unshift(
        createAlert({
          type: 'Crowd density reached caution level',
          description: `Occupancy reached ${nextOcc}/${cap} (${nextSafety.densityPercent}%).`,
          severity: 'Warning',
          timestamp: now,
          source: 'DEMO',
        })
      );
    }

    return {
      ...prev,
      lastUpdated: now,
      crowd: {
        ...prev.crowd,
        totalEntries: nextEntries,
        recentEntryRatePerMin: 28,
        recentExitRatePerMin: 6,
        recentNetEntryRatePerMin: 22,
      },
      gateHistory: newGateHistory.slice(0, 25),
      alerts: newAlerts.slice(0, 60),
    };
  }

  if (action === 'caution') {
    const targetOcc = Math.round(cap * ((settings.cautionThreshold + 10) / 100)); // ~70%
    const totalEntries = prev.crowd.totalExits + targetOcc;
    return {
      ...prev,
      scenario: 'caution',
      lastUpdated: now,
      manualEvacuation: false,
      demoGateOverrides: null,
      environment: {
        ...prev.environment,
        flameDetected: false,
        mq2Value: 185,
        mq135Value: 240,
        temperature: 31.4,
      },
      crowd: {
        ...prev.crowd,
        totalEntries,
        recentEntryRatePerMin: 18,
        recentExitRatePerMin: 8,
        recentNetEntryRatePerMin: 10,
      },
      alerts: [
        createAlert({
          type: 'Crowd density reached caution level',
          description: `Occupancy simulated at ${targetOcc}/${cap} (${Math.round((targetOcc / cap) * 100)}%). Caution advisory active.`,
          severity: 'Warning',
          timestamp: now,
          source: 'DEMO',
        }),
        ...prev.alerts,
      ].slice(0, 60),
    };
  }

  if (action === 'danger') {
    const targetOcc = Math.round(cap * ((settings.dangerThreshold + 5) / 100)); // ~90%
    const totalEntries = prev.crowd.totalExits + targetOcc;
    return {
      ...prev,
      scenario: 'danger',
      lastUpdated: now,
      manualEvacuation: false,
      demoGateOverrides: null,
      environment: {
        ...prev.environment,
        flameDetected: false,
        mq2Value: 210,
        mq135Value: 295,
        temperature: 33.8,
      },
      crowd: {
        ...prev.crowd,
        totalEntries,
        recentEntryRatePerMin: 24,
        recentExitRatePerMin: 5,
        recentNetEntryRatePerMin: 19,
      },
      gateHistory: [
        {
          id: `gh-${now}`,
          time: timeLabel,
          gate: 'Entry Gate 1',
          action: 'CLOSED',
          reason: `Crowd danger (> ${settings.dangerThreshold}%) — New entries stopped; Exit Gate 2 remains OPEN`,
        },
        ...prev.gateHistory,
      ].slice(0, 25),
      alerts: [
        createAlert({
          type: 'Crowd density exceeded safe threshold',
          description: `Occupancy reached ${targetOcc}/${cap} (${Math.round((targetOcc / cap) * 100)}%). Entry Gate 1 CLOSED, Buzzer activated.`,
          severity: 'Critical',
          timestamp: now,
          source: 'DEMO',
        }),
        ...prev.alerts,
      ].slice(0, 60),
    };
  }

  if (action === 'gas_warning') {
    return {
      ...prev,
      scenario: 'gas_warning',
      lastUpdated: now,
      environment: {
        ...prev.environment,
        mq2Value: Math.max(settings.mq2WarningThreshold + 95, 545),
        mq135Value: Math.max(settings.mq135WarningThreshold + 85, 505),
        temperature: Math.max(prev.environment.temperature, settings.tempWarningThreshold + 1.5),
      },
      alerts: [
        createAlert({
          type: 'Smoke/gas warning',
          description: 'Indicative MQ-2 smoke & MQ-135 air quality readings crossed warning threshold. Inspect ventilation & kitchen/lamp area.',
          severity: 'Warning',
          timestamp: now,
          source: 'DEMO',
        }),
        createAlert({
          type: 'High temperature warning',
          description: `DHT11 ambient temperature elevated above ${settings.tempWarningThreshold}°C warning level.`,
          severity: 'Warning',
          timestamp: now + 1,
          source: 'DEMO',
        }),
        ...prev.alerts,
      ].slice(0, 60),
    };
  }

  if (action === 'fire_emergency') {
    return {
      ...prev,
      scenario: 'fire_emergency',
      lastUpdated: now,
      manualEvacuation: true,
      demoGateOverrides: null,
      environment: {
        ...prev.environment,
        flameDetected: true,
        mq2Value: Math.max(settings.mq2DangerThreshold + 90, 840),
        mq135Value: Math.max(settings.mq135DangerThreshold + 60, 780),
        temperature: Math.max(settings.tempCriticalThreshold + 3, 48.2),
      },
      lighting: {
        ...prev.lighting,
        lightsOn: true,
        ledStripStatus: 'EMERGENCY STROBE (RED)',
      },
      gateHistory: [
        {
          id: `gh-${now}`,
          time: timeLabel,
          gate: 'Gate 1 & Gate 2',
          action: 'FORCED OPEN',
          reason: 'FIRE EMERGENCY OVERRIDE — All gates opened immediately for evacuation',
        },
        ...prev.gateHistory,
      ].slice(0, 25),
      alerts: [
        createAlert({
          type: 'Emergency evacuation activated',
          description: 'EVACUATE: All gates forced OPEN, buzzer siren active, emergency strobe enabled.',
          severity: 'Emergency',
          timestamp: now + 1,
          source: 'DEMO',
        }),
        createAlert({
          type: 'Flame detected',
          description: 'IR Flame sensor triggered! Critical fire & smoke hazard detected inside pandal.',
          severity: 'Emergency',
          timestamp: now,
          source: 'DEMO',
        }),
        ...prev.alerts,
      ].slice(0, 60),
    };
  }

  if (action === 'night_mode') {
    const nextDark = !prev.lighting.isDark;
    return {
      ...prev,
      lastUpdated: now,
      lighting: {
        ...prev.lighting,
        isDark: nextDark,
        ldrValue: nextDark ? 120 : 710,
        lightsOn: nextDark,
        ledStripStatus: nextDark ? 'ON — Warm Festival Glow' : 'STANDBY (Daylight)',
      },
      alerts: [
        createAlert({
          type: nextDark ? 'Night lighting activated' : 'Daylight mode detected',
          description: nextDark
            ? 'LDR sensor detected darkness. Automatic lighting MOSFET & WS2812B LED strip switched ON.'
            : 'LDR sensor detected daylight. Automatic lighting switched to standby.',
          severity: 'Information',
          timestamp: now,
          source: 'DEMO',
        }),
        ...prev.alerts,
      ].slice(0, 60),
    };
  }

  if (action === 'toggle_evacuation') {
    const nextEvac = !prev.manualEvacuation;
    return {
      ...prev,
      scenario: nextEvac ? 'fire_emergency' : 'normal',
      lastUpdated: now,
      manualEvacuation: nextEvac,
      demoGateOverrides: null,
      environment: nextEvac
        ? prev.environment
        : {
            ...prev.environment,
            flameDetected: false,
            mq2Value: 155,
            mq135Value: 205,
            temperature: 29.5,
          },
      gateHistory: [
        {
          id: `gh-${now}`,
          time: timeLabel,
          gate: 'Gate 1 & Gate 2',
          action: nextEvac ? 'FORCED OPEN' : 'OPEN',
          reason: nextEvac
            ? 'Operator triggered Manual Evacuation Mode in Demo'
            : 'Evacuation mode deactivated — Normal conditions restored',
        },
        ...prev.gateHistory,
      ].slice(0, 25),
      alerts: [
        createAlert({
          type: nextEvac ? 'Emergency evacuation activated' : 'Normal conditions restored',
          description: nextEvac
            ? 'Manual evacuation override activated. All gates forced OPEN.'
            : 'Manual evacuation cleared. System returned to normal monitoring.',
          severity: nextEvac ? 'Emergency' : 'Information',
          timestamp: now,
          source: 'DEMO',
        }),
        ...prev.alerts,
      ].slice(0, 60),
    };
  }

  if (action === 'demo_gate_toggle' && payload) {
    const { gateKey, nextState } = payload; // gateKey: 'gate1' | 'gate2'
    return {
      ...prev,
      lastUpdated: now,
      demoGateOverrides: {
        ...(prev.demoGateOverrides || {}),
        [gateKey]: nextState,
      },
      gateHistory: [
        {
          id: `gh-${now}`,
          time: timeLabel,
          gate: gateKey === 'gate1' ? 'Entry Gate 1' : 'Entry Gate 2',
          action: nextState,
          reason: 'Manual testing control (DEMO MODE only)',
        },
        ...prev.gateHistory,
      ].slice(0, 25),
    };
  }

  if (action === 'clear_gate_overrides') {
    return {
      ...prev,
      lastUpdated: now,
      demoGateOverrides: null,
      gateHistory: [
        {
          id: `gh-${now}`,
          time: timeLabel,
          gate: 'Gate 1 & Gate 2',
          action: 'AUTO',
          reason: 'Returned to automatic safety gate control',
        },
        ...prev.gateHistory,
      ].slice(0, 25),
    };
  }

  return prev;
}
