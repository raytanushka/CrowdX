/**
 * Core safety, crowd counting, density, environment, and predictive analytics calculations
 * for the Smart Pandal Safety & Crowd Monitoring System.
 */

export const DEFAULT_SETTINGS = {
  maxCapacity: 600,
  cautionThreshold: 60, // %
  dangerThreshold: 85, // %
  tempWarningThreshold: 38, // °C
  tempCriticalThreshold: 45, // °C
  mq2WarningThreshold: 450, // Indicative ADC/index (0-1023 or scaled prototype reading)
  mq2DangerThreshold: 750,
  mq135WarningThreshold: 420,
  mq135DangerThreshold: 720,
  surgeEntriesPerMin: 25,
  buzzerEnabled: true,
  soundAlertsEnabled: true,
  surgeAlertsEnabled: true,
  staleTimeoutSeconds: 15,
};

/**
 * Clamp occupancy so it never becomes negative or exceeds configured max capacity
 * in dashboard calculations.
 */
export function calculateOccupancy(totalEntries = 0, totalExits = 0, maxCapacity = 600) {
  const safeEntries = Math.max(0, Number(totalEntries) || 0);
  const safeExits = Math.max(0, Number(totalExits) || 0);
  const safeCap = Math.max(1, Number(maxCapacity) || 600);
  const rawNet = safeEntries - safeExits;
  const occupancy = Math.max(0, Math.min(safeCap, rawNet));
  return {
    occupancy,
    rawNet,
    totalEntries: safeEntries,
    totalExits: safeExits,
  };
}

/**
 * Compute crowd density percentage (0-100+).
 */
export function calculateDensityPercent(occupancy, maxCapacity) {
  const safeCap = Math.max(1, Number(maxCapacity) || 600);
  const safeOcc = Math.max(0, Number(occupancy) || 0);
  return Math.round((safeOcc / safeCap) * 1000) / 10; // 1 decimal place
}

/**
 * Density rules:
 * - Below cautionThreshold (60%) = NORMAL
 * - cautionThreshold (60%) to dangerThreshold (85%) = CAUTION
 * - Above dangerThreshold (85%) = DANGER
 */
export function getDensityLevel(densityPercent, cautionThreshold = 60, dangerThreshold = 85) {
  if (densityPercent > dangerThreshold) return 'DANGER';
  if (densityPercent >= cautionThreshold) return 'CAUTION';
  return 'NORMAL';
}

/**
 * Evaluate individual environmental sensors against configured thresholds.
 * Note: MQ-135 and MQ-2 are indicative prototype readings, not certified AQI/ppm.
 */
export function evaluateEnvironmentState(environment = {}, settings = DEFAULT_SETTINGS) {
  const temp = Number(environment.temperature ?? 0);
  const humidity = Number(environment.humidity ?? 0);
  const mq2 = Number(environment.mq2Value ?? 0);
  const mq135 = Number(environment.mq135Value ?? 0);
  const flameDetected = Boolean(environment.flameDetected);

  let tempState = 'NORMAL';
  if (temp >= settings.tempCriticalThreshold) tempState = 'DANGER';
  else if (temp >= settings.tempWarningThreshold) tempState = 'WARNING';

  let mq2State = 'NORMAL';
  if (mq2 >= settings.mq2DangerThreshold) mq2State = 'DANGER';
  else if (mq2 >= settings.mq2WarningThreshold) mq2State = 'WARNING';

  let mq135State = 'NORMAL';
  if (mq135 >= settings.mq135DangerThreshold) mq135State = 'DANGER';
  else if (mq135 >= settings.mq135WarningThreshold) mq135State = 'WARNING';

  const flameState = flameDetected ? 'DANGER' : 'NORMAL';

  const hasFireOrCriticalHazard =
    flameDetected || mq2State === 'DANGER' || tempState === 'DANGER';

  const hasWarningHazard =
    mq2State === 'WARNING' || mq135State === 'WARNING' || mq135State === 'DANGER' || tempState === 'WARNING';

  return {
    temperature: temp,
    humidity,
    mq2Value: mq2,
    mq135Value: mq135,
    flameDetected,
    tempState,
    mq2State,
    mq135State,
    flameState,
    hasFireOrCriticalHazard,
    hasWarningHazard,
  };
}

/**
 * Evaluate overall pandal safety status and gate control rules.
 *
 * PRIORITY ORDER (CRITICAL):
 * 1. Emergency Evacuation (Fire / Critical Gas / Critical Temp / Manual Evacuate):
 *    - Overrides crowd control
 *    - Forces ALL gates OPEN
 *    - Displays EVACUATE
 *    - Activates buzzer
 * 2. Crowd Danger (Density > 85%):
 *    - Stops accepting new entries (Gate 1 CLOSED)
 *    - Keeps Exit Gate 2 OPEN
 *    - Activates buzzer (if configured)
 * 3. Caution / Environment Warning:
 *    - Gates remain OPEN, caution indicator shown
 * 4. Normal:
 *    - Safe operation, gates OPEN
 */
export function evaluateSafetyState({
  occupancy,
  maxCapacity,
  environment,
  settings = DEFAULT_SETTINGS,
  manualEvacuation = false,
  demoGateOverrides = null,
}) {
  const densityPercent = calculateDensityPercent(occupancy, maxCapacity);
  const densityLevel = getDensityLevel(
    densityPercent,
    settings.cautionThreshold,
    settings.dangerThreshold
  );
  const envEval = evaluateEnvironmentState(environment, settings);

  const emergencyEvacuation = envEval.hasFireOrCriticalHazard || Boolean(manualEvacuation);
  const crowdDanger = !emergencyEvacuation && densityLevel === 'DANGER';

  let systemStatus = 'SAFE';
  let statusMessage = 'All systems are operating normally.';
  let gate1Status = 'OPEN'; // Entry Gate 1
  let gate2Status = 'OPEN'; // Entry/Exit Gate 2 (keeps exits available)
  let gateControlReason = 'Automatic Mode — Normal Entry & Exit Flow';
  let buzzerActive = false;

  if (emergencyEvacuation) {
    systemStatus = 'EVACUATE';
    if (envEval.flameDetected) {
      statusMessage = 'FIRE / FLAME DETECTED — Emergency evacuation active! All gates forced OPEN.';
    } else if (envEval.mq2State === 'DANGER') {
      statusMessage = 'CRITICAL SMOKE / GAS HAZARD — Emergency evacuation active! All gates forced OPEN.';
    } else if (envEval.tempState === 'DANGER') {
      statusMessage = 'CRITICAL HIGH TEMPERATURE — Emergency evacuation active! All gates forced OPEN.';
    } else {
      statusMessage = 'MANUAL EVACUATION ACTIVATED — All gates forced OPEN.';
    }
    // Emergency ALWAYS forces both gates open and overrides any manual or crowd lock
    gate1Status = 'OPEN';
    gate2Status = 'OPEN';
    gateControlReason = 'EMERGENCY OVERRIDE — All gates locked OPEN for evacuation';
    buzzerActive = Boolean(settings.buzzerEnabled);
  } else if (crowdDanger) {
    systemStatus = 'DANGER';
    statusMessage = `Crowd density exceeded ${settings.dangerThreshold}% — New entries halted. Exit gate remains open.`;
    gate1Status = 'CLOSED';
    gate2Status = 'OPEN';
    gateControlReason = `Crowd Danger (> ${settings.dangerThreshold}%) — Entry Gate 1 CLOSED, Exit Gate 2 OPEN`;
    buzzerActive = Boolean(settings.buzzerEnabled);
  } else if (densityLevel === 'CAUTION' || envEval.hasWarningHazard) {
    systemStatus = 'CAUTION';
    if (envEval.hasWarningHazard && densityLevel === 'CAUTION') {
      statusMessage = 'Crowd caution & environmental warning active. Monitor closely.';
    } else if (envEval.hasWarningHazard) {
      statusMessage = 'Environmental sensor warning detected. Check Fire & Environment page.';
    } else {
      statusMessage = `Crowd density reached caution zone (${settings.cautionThreshold}%–${settings.dangerThreshold}%).`;
    }
    gate1Status = 'OPEN';
    gate2Status = 'OPEN';
    gateControlReason = 'Automatic Mode — Caution monitoring active (Gates OPEN)';
  }

  // Allow demo-mode manual gate testing ONLY when not in emergency evacuation
  // and never allow closing exit gate during crowd danger or emergency.
  if (demoGateOverrides && !emergencyEvacuation) {
    if (demoGateOverrides.gate1) {
      gate1Status = demoGateOverrides.gate1;
      gateControlReason = 'DEMO Manual Test Override active on Gate 1';
    }
    if (demoGateOverrides.gate2 && !crowdDanger) {
      gate2Status = demoGateOverrides.gate2;
      gateControlReason = 'DEMO Manual Test Override active on Gate 2';
    }
  }

  return {
    systemStatus,
    statusMessage,
    densityPercent,
    densityLevel,
    emergencyEvacuation,
    crowdDanger,
    gate1Status,
    gate2Status,
    gateControlReason,
    buzzerActive,
    envEval,
  };
}

/**
 * Time-to-full formula:
 * Time to full = (Maximum capacity - Current occupancy) / Recent net entry rate
 *
 * Show estimate only when net entry rate > 0. Otherwise display "Not increasing".
 */
export function calculateTimeToFull(maxCapacity, currentOccupancy, recentNetEntryRatePerMin) {
  const rate = Number(recentNetEntryRatePerMin ?? 0);
  const remaining = Math.max(0, Number(maxCapacity) - Number(currentOccupancy));

  if (rate <= 0) {
    return {
      isIncreasing: false,
      minutes: null,
      label: 'Not increasing',
    };
  }

  if (remaining <= 0) {
    return {
      isIncreasing: true,
      minutes: 0,
      label: 'At Capacity (0 min)',
    };
  }

  const minutes = remaining / rate;
  if (minutes < 1) {
    return {
      isIncreasing: true,
      minutes,
      label: '< 1 min',
    };
  }
  if (minutes >= 60) {
    const hrs = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    return {
      isIncreasing: true,
      minutes: Math.round(minutes),
      label: `${hrs} hr ${mins} min`,
    };
  }
  return {
    isIncreasing: true,
    minutes: Math.round(minutes),
    label: `~${Math.round(minutes)} min`,
  };
}

/**
 * Detect unusual entry surge from recent entry rate vs configured surge threshold.
 */
export function detectEntrySurge(recentEntryRatePerMin, surgeThreshold = 25) {
  const rate = Number(recentEntryRatePerMin ?? 0);
  const isSurge = rate >= surgeThreshold;
  return {
    isSurge,
    ratePerMin: Math.round(rate * 10) / 10,
    threshold: surgeThreshold,
  };
}

/**
 * Compute peak crowd point from history array [{ label, occupancy }].
 */
export function findPeakCrowd(history = []) {
  if (!Array.isArray(history) || history.length === 0) {
    return { label: '--', occupancy: 0 };
  }
  return history.reduce(
    (peak, point) => (point.occupancy > peak.occupancy ? point : peak),
    { label: history[0].label || '--', occupancy: history[0].occupancy || 0 }
  );
}

/**
 * Detect whether ESP32 data is stale / device offline in LIVE MODE.
 */
export function isDeviceStale(lastUpdatedMs, nowMs = Date.now(), staleTimeoutSeconds = 15) {
  if (!lastUpdatedMs) return true;
  return nowMs - Number(lastUpdatedMs) > staleTimeoutSeconds * 1000;
}
