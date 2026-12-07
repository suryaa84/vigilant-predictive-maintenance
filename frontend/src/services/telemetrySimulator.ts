import type {
  SensorType,
  SensorThresholds,
  ThresholdConfig,
  LiveTelemetryPoint,
  SensorHealthStatus,
} from '../types/telemetry';

export interface MachineTelemetryProfile {
  id: string;
  name: string;
  baseRpm: number;
  ratedRpm: number;
  baseVibration: number;
  baseTemperature: number;
  baseAcoustic: number;
  vibrationVariance: number;
  tempDriftSpeed: number;
  acousticVariance: number;
  rpmVariance: number;
  defaultStatus: SensorHealthStatus;
}

export const MACHINE_PROFILES: Record<string, MachineTelemetryProfile> = {
  'DEMO-MTR-01': {
    id: 'DEMO-MTR-01',
    name: 'Demo Motor 01',
    baseRpm: 1480,
    ratedRpm: 1500,
    baseVibration: 2.38,
    baseTemperature: 46.8,
    baseAcoustic: 66.8,
    vibrationVariance: 0.12,
    tempDriftSpeed: 0.05,
    acousticVariance: 0.8,
    rpmVariance: 3,
    defaultStatus: 'normal',
  },
  'DEMO-PMP-02': {
    id: 'DEMO-PMP-02',
    name: 'Demo Pump 02',
    baseRpm: 2920,
    ratedRpm: 3000,
    baseVibration: 3.55, // In warning zone (> 2.80 mm/s)
    baseTemperature: 58.4,
    baseAcoustic: 76.2, // Cavitation harmonics
    vibrationVariance: 0.28,
    tempDriftSpeed: 0.08,
    acousticVariance: 1.4,
    rpmVariance: 8,
    defaultStatus: 'warning',
  },
  'DEMO-CMP-03': {
    id: 'DEMO-CMP-03',
    name: 'Demo Compressor 03',
    baseRpm: 3550,
    ratedRpm: 3600,
    baseVibration: 1.85,
    baseTemperature: 52.0,
    baseAcoustic: 69.4,
    vibrationVariance: 0.09,
    tempDriftSpeed: 0.04,
    acousticVariance: 0.6,
    rpmVariance: 4,
    defaultStatus: 'normal',
  },
};

export const getDefaultThresholdsForMachine = (machineId: string): SensorThresholds => {
  const profile = MACHINE_PROFILES[machineId] || MACHINE_PROFILES['DEMO-MTR-01'];

  // RPM thresholds adapted to machine rated speed
  const rpmWarnUpper = Math.round(profile.ratedRpm * 1.015);
  const rpmCritUpper = Math.round(profile.ratedRpm * 1.035);

  return {
    vibration: {
      sensor: 'vibration',
      name: 'Vibration RMS Velocity',
      unit: 'mm/s',
      warning: 2.8,
      critical: 4.5,
      min: 0.5,
      max: 8.0,
      step: 0.1,
      standard: 'ISO 10816-3 Class II (Rigid Mount)',
      description: 'Threshold boundary between ISO Zone A/B (Good) and Zone C (Unrestricted Operation boundary).',
    },
    temperature: {
      sensor: 'temperature',
      name: 'Surface Temperature',
      unit: '°C',
      warning: 65.0,
      critical: 80.0,
      min: 20.0,
      max: 110.0,
      step: 0.5,
      standard: 'NEMA Motor Stator Insulation Class F',
      description: 'Continuous surface thermocouple measurement at motor drive-end bearing housing.',
    },
    rpm: {
      sensor: 'rpm',
      name: 'Motor Operating Speed',
      unit: 'RPM',
      warning: rpmWarnUpper,
      critical: rpmCritUpper,
      min: Math.round(profile.ratedRpm * 0.8),
      max: Math.round(profile.ratedRpm * 1.15),
      step: 5,
      standard: `Rated: ${profile.ratedRpm} RPM Slip Standard`,
      description: 'Optical encoder speed tracking. Alerts on overspeed or high slip under excessive mechanical torque.',
    },
    acoustic: {
      sensor: 'acoustic',
      name: 'Acoustic Sound Level',
      unit: 'dB',
      warning: 75.0,
      critical: 85.0,
      min: 40.0,
      max: 105.0,
      step: 0.5,
      standard: 'OSHA / ISO 3744 Acoustic Field Limit',
      description: 'Airborne high-frequency sound pressure level tracking bearing micro-clicks and fluid cavitation.',
    },
  };
};

export const evaluateSensorStatus = (
  value: number,
  threshold: ThresholdConfig
): SensorHealthStatus => {
  if (value >= threshold.critical) {
    return 'critical';
  }
  if (value >= threshold.warning) {
    return 'warning';
  }
  return 'normal';
};

export interface ThresholdValidationResult {
  valid: boolean;
  value: number;
  error?: string;
}

/**
 * Validate a candidate threshold edit against non-negativity, sensor bounds,
 * and warning < critical ordering constraints.
 */
export const validateThresholdValue = (
  config: ThresholdConfig,
  key: 'warning' | 'critical',
  rawValue: number
): ThresholdValidationResult => {
  if (!Number.isFinite(rawValue) || Number.isNaN(rawValue)) {
    return {
      valid: false,
      value: config[key],
      error: 'Enter a valid numeric value.',
    };
  }

  if (rawValue < 0) {
    return {
      valid: false,
      value: config[key],
      error: `Negative values are not allowed (minimum ${config.min} ${config.unit}).`,
    };
  }

  if (rawValue < config.min || rawValue > config.max) {
    return {
      valid: false,
      value: config[key],
      error: `Must be between ${config.min} and ${config.max} ${config.unit}.`,
    };
  }

  if (key === 'warning' && rawValue >= config.critical) {
    return {
      valid: false,
      value: config[key],
      error: `Warning limit must be less than Critical (${config.critical} ${config.unit}).`,
    };
  }

  if (key === 'critical' && rawValue <= config.warning) {
    return {
      valid: false,
      value: config[key],
      error: `Critical limit must be greater than Warning (${config.warning} ${config.unit}).`,
    };
  }

  // Round according to step precision to avoid floating point artifacts
  const decimals = config.step < 1 ? 1 : 0;
  const rounded = +rawValue.toFixed(decimals);

  return { valid: true, value: rounded };
};

export const THRESHOLD_STORAGE_PREFIX = 'vigilant-live-thresholds-';

export function loadSavedThresholds(machineId: string): SensorThresholds {
  const defaults = getDefaultThresholdsForMachine(machineId);
  try {
    if (typeof localStorage === 'undefined') return defaults;
    const raw = localStorage.getItem(`${THRESHOLD_STORAGE_PREFIX}${machineId}`);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<Record<SensorType, { warning?: number; critical?: number }>>;

    const result: SensorThresholds = { ...defaults };
    (['vibration', 'temperature', 'rpm', 'acoustic'] as SensorType[]).forEach((sensor) => {
      const saved = parsed[sensor];
      if (!saved) return;

      const base = { ...defaults[sensor] };
      if (typeof saved.critical === 'number') {
        const critCheck = validateThresholdValue(base, 'critical', saved.critical);
        if (critCheck.valid) {
          base.critical = critCheck.value;
        }
      }
      if (typeof saved.warning === 'number') {
        const warnCheck = validateThresholdValue(base, 'warning', saved.warning);
        if (warnCheck.valid) {
          base.warning = warnCheck.value;
        }
      }
      result[sensor] = base;
    });

    return result;
  } catch {
    return defaults;
  }
}

export function saveThresholds(machineId: string, thresholds: SensorThresholds): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const compact: Record<SensorType, { warning: number; critical: number }> = {
      vibration: { warning: thresholds.vibration.warning, critical: thresholds.vibration.critical },
      temperature: { warning: thresholds.temperature.warning, critical: thresholds.temperature.critical },
      rpm: { warning: thresholds.rpm.warning, critical: thresholds.rpm.critical },
      acoustic: { warning: thresholds.acoustic.warning, critical: thresholds.acoustic.critical },
    };
    localStorage.setItem(`${THRESHOLD_STORAGE_PREFIX}${machineId}`, JSON.stringify(compact));
  } catch {
    // Ignore storage quota / access errors
  }
}

export function clearSavedThresholds(machineId: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(`${THRESHOLD_STORAGE_PREFIX}${machineId}`);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Format a Date object into human-readable HH:MM:SS
 */
export const formatTime = (d: Date): string => {
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

/**
 * Generate historical data points leading up to the current moment.
 */
export const generateInitialHistory = (
  machineId: string,
  count = 24
): LiveTelemetryPoint[] => {
  const profile = MACHINE_PROFILES[machineId] || MACHINE_PROFILES['DEMO-MTR-01'];
  const points: LiveTelemetryPoint[] = [];
  const now = Date.now();
  const intervalSeconds = 2; // 2 seconds apart

  let prevVibration = profile.baseVibration;
  let prevTemp = profile.baseTemperature;
  let prevRpm = profile.baseRpm;
  let prevAcoustic = profile.baseAcoustic;

  for (let i = count - 1; i >= 0; i--) {
    const pointTime = new Date(now - i * intervalSeconds * 1000);
    const harmonicSin = Math.sin((count - i) * 0.45);
    const microNoise = (Math.random() - 0.5) * 2;

    const vibration = +(
      prevVibration * 0.85 +
      (profile.baseVibration + harmonicSin * profile.vibrationVariance * 0.6 + microNoise * profile.vibrationVariance * 0.4) * 0.15
    ).toFixed(2);

    const temperature = +(
      prevTemp * 0.96 +
      (profile.baseTemperature + (Math.random() - 0.5) * 0.3) * 0.04
    ).toFixed(1);

    const rpm = Math.round(
      prevRpm * 0.8 +
      (profile.baseRpm + (Math.random() - 0.5) * profile.rpmVariance) * 0.2
    );

    const acoustic = +(
      prevAcoustic * 0.85 +
      (profile.baseAcoustic + harmonicSin * 0.5 + (Math.random() - 0.5) * profile.acousticVariance) * 0.15
    ).toFixed(1);

    const vibrationPeak = +(vibration * 1.48 + Math.random() * 0.12).toFixed(2);

    points.push({
      id: `hist-${pointTime.getTime()}-${i}`,
      time: formatTime(pointTime),
      fullTimestamp: pointTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      vibration,
      vibrationPeak,
      temperature,
      rpm,
      acoustic,
    });

    prevVibration = vibration;
    prevTemp = temperature;
    prevRpm = rpm;
    prevAcoustic = acoustic;
  }

  return points;
};

let frameSeq = 0;

/**
 * Generate the next single live telemetry point.
 * Anomaly injection and post-anomaly recovery use deterministic step convergence
 * so threshold crossings and recovery behavior are reproducible.
 */
export const generateNextTelemetryPoint = (
  previous: LiveTelemetryPoint | null,
  machineId: string,
  injectAnomaly = false
): LiveTelemetryPoint => {
  const profile = MACHINE_PROFILES[machineId] || MACHINE_PROFILES['DEMO-MTR-01'];
  const now = new Date();
  frameSeq += 1;

  const prevVib = previous ? previous.vibration : profile.baseVibration;
  const prevTemp = previous ? previous.temperature : profile.baseTemperature;
  const prevRpm = previous ? previous.rpm : profile.baseRpm;
  const prevAcoustic = previous ? previous.acoustic : profile.baseAcoustic;

  const isRecovering =
    !injectAnomaly &&
    Boolean(
      previous?.isAnomaly ||
        prevVib - profile.baseVibration > 0.5 ||
        prevTemp - profile.baseTemperature > 3.0 ||
        prevAcoustic - profile.baseAcoustic > 2.5 ||
        prevRpm - profile.baseRpm > profile.rpmVariance * 3
    );

  // Subtle deterministic harmonic modulation + micro variation during steady state
  const wave = Math.sin(now.getTime() / 2500);
  const microJitter = injectAnomaly || isRecovering ? 0 : (Math.random() - 0.5) * 2;

  let targetVibration =
    profile.baseVibration +
    wave * profile.vibrationVariance * 0.7 +
    microJitter * profile.vibrationVariance * 0.3;
  let targetTemp = profile.baseTemperature + microJitter * 0.2;
  let targetRpm = profile.baseRpm + Math.round(microJitter * profile.rpmVariance);
  let targetAcoustic =
    profile.baseAcoustic +
    wave * 0.6 +
    microJitter * profile.acousticVariance * 0.4;

  // Deterministic anomaly injection (guaranteed to cross thresholds across all machines)
  if (injectAnomaly) {
    targetVibration = Math.max(profile.baseVibration + 3.6, 6.2);
    targetTemp = Math.max(profile.baseTemperature + 24.0, 72.0);
    targetRpm = Math.round(profile.ratedRpm * 1.045);
    targetAcoustic = Math.max(profile.baseAcoustic + 20.0, 88.0);
  }

  const vibAlpha = injectAnomaly ? 0.65 : isRecovering ? 0.55 : 0.25;
  const tempAlpha = injectAnomaly ? 0.55 : isRecovering ? 0.55 : 0.06;
  const rpmAlpha = injectAnomaly ? 0.65 : isRecovering ? 0.55 : 0.3;
  const acousticAlpha = injectAnomaly ? 0.65 : isRecovering ? 0.55 : 0.25;

  const vibration = +(prevVib * (1 - vibAlpha) + targetVibration * vibAlpha).toFixed(2);
  const temperature = +(prevTemp * (1 - tempAlpha) + targetTemp * tempAlpha).toFixed(1);
  const rpm = Math.round(prevRpm * (1 - rpmAlpha) + targetRpm * rpmAlpha);
  const acoustic = +(prevAcoustic * (1 - acousticAlpha) + targetAcoustic * acousticAlpha).toFixed(1);
  const vibrationPeak = +(vibration * 1.45 + (injectAnomaly ? 0.15 : Math.random() * 0.15)).toFixed(2);

  return {
    id: `live-${now.getTime()}-${frameSeq}`,
    time: formatTime(now),
    fullTimestamp: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    vibration,
    vibrationPeak,
    temperature,
    rpm,
    acoustic,
    isAnomaly: injectAnomaly,
  };
};
