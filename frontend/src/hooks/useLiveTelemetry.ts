import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import type {
  SensorType,
  SensorThresholds,
  LiveTelemetryPoint,
  LiveAlertItem,
  SensorStats,
  SensorHealthStatus,
} from '../types/telemetry';
import {
  getDefaultThresholdsForMachine,
  generateInitialHistory,
  generateNextTelemetryPoint,
  evaluateSensorStatus,
  validateThresholdValue,
} from '../services/telemetrySimulator';

const MAX_BUFFER_POINTS = 35;
const THRESHOLD_STORAGE_PREFIX = 'vigilant-live-thresholds-';

function loadSavedThresholds(machineId: string): SensorThresholds {
  const defaults = getDefaultThresholdsForMachine(machineId);
  try {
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

function saveThresholds(machineId: string, thresholds: SensorThresholds): void {
  try {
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

export interface UseLiveTelemetryOptions {
  machineId: string;
  defaultIntervalMs?: number;
}

export function useLiveTelemetry({
  machineId,
  defaultIntervalMs = 1500,
}: UseLiveTelemetryOptions) {
  // 1. Initial State Initialization
  const [prevMachineId, setPrevMachineId] = useState(machineId);
  const [thresholds, setThresholds] = useState<SensorThresholds>(() =>
    loadSavedThresholds(machineId)
  );

  const [readings, setReadings] = useState<LiveTelemetryPoint[]>(() =>
    generateInitialHistory(machineId, 24)
  );

  const [isStreaming, setIsStreaming] = useState<boolean>(true);
  const [sampleIntervalMs, setSampleIntervalMs] = useState<number>(defaultIntervalMs);
  const [anomalyMode, setAnomalyMode] = useState<boolean>(false);
  const [alerts, setAlerts] = useState<LiveAlertItem[]>([]);
  const [lastUpdated, setLastUpdated] = useState<string>(() => new Date().toLocaleTimeString());

  // Sync state when machineId changes without unmount
  if (prevMachineId !== machineId) {
    setPrevMachineId(machineId);
    setThresholds(loadSavedThresholds(machineId));
    setReadings(generateInitialHistory(machineId, 24));
    setAnomalyMode(false);
    setAlerts([]);
    setLastUpdated(new Date().toLocaleTimeString());
  }

  // Track previous sensor statuses to avoid alert flooding
  const lastAlertTimesRef = useRef<Record<string, number>>({});
  const lastKnownStatusesRef = useRef<Record<SensorType, SensorHealthStatus>>({
    vibration: 'normal',
    temperature: 'normal',
    rpm: 'normal',
    acoustic: 'normal',
  });
  const trackedMachineRef = useRef<string>(machineId);

  useEffect(() => {
    if (trackedMachineRef.current !== machineId) {
      trackedMachineRef.current = machineId;
      lastAlertTimesRef.current = {};
      lastKnownStatusesRef.current = {
        vibration: 'normal',
        temperature: 'normal',
        rpm: 'normal',
        acoustic: 'normal',
      };
    }
  }, [machineId]);

  // Keep a ref to anomalyMode so the interval tick always reads the latest flag
  const anomalyModeRef = useRef(anomalyMode);
  useEffect(() => {
    anomalyModeRef.current = anomalyMode;
  }, [anomalyMode]);

  // Current latest reading point
  const currentPoint = readings[readings.length - 1] || readings[0];
  const previousPoint = readings.length > 1 ? readings[readings.length - 2] : null;

  // 3. Evaluate Sensor Statuses & Generate Real-time Alerts
  const sensorStatuses = useMemo<Record<SensorType, SensorHealthStatus>>(() => {
    if (!currentPoint) {
      return {
        vibration: 'normal',
        temperature: 'normal',
        rpm: 'normal',
        acoustic: 'normal',
      };
    }

    return {
      vibration: evaluateSensorStatus(currentPoint.vibration, thresholds.vibration),
      temperature: evaluateSensorStatus(currentPoint.temperature, thresholds.temperature),
      rpm: evaluateSensorStatus(currentPoint.rpm, thresholds.rpm),
      acoustic: evaluateSensorStatus(currentPoint.acoustic, thresholds.acoustic),
    };
  }, [currentPoint, thresholds]);

  // Overall combined machine health status
  const overallMachineStatus = useMemo<SensorHealthStatus>(() => {
    const statuses = Object.values(sensorStatuses);
    if (statuses.includes('critical')) return 'critical';
    if (statuses.includes('warning')) return 'warning';
    return 'normal';
  }, [sensorStatuses]);

  // Check and dispatch alerts whenever statuses update
  useEffect(() => {
    if (!currentPoint) return;

    const now = Date.now();
    const newAlerts: LiveAlertItem[] = [];

    (Object.keys(sensorStatuses) as SensorType[]).forEach((sensor) => {
      const status = sensorStatuses[sensor];
      const prevStatus = lastKnownStatusesRef.current[sensor];
      const thresholdConfig = thresholds[sensor];
      const val =
        sensor === 'vibration'
          ? currentPoint.vibration
          : sensor === 'temperature'
          ? currentPoint.temperature
          : sensor === 'rpm'
          ? currentPoint.rpm
          : currentPoint.acoustic;

      // Trigger alert if status escalated or if in abnormal state and cooldown expired (12s)
      const lastAlertTime = lastAlertTimesRef.current[sensor] || 0;
      const isEscalation = (status === 'critical' && prevStatus !== 'critical') ||
                           (status === 'warning' && prevStatus === 'normal');
      const cooldownExpired = now - lastAlertTime > 12000;

      if ((status === 'warning' || status === 'critical') && (isEscalation || cooldownExpired)) {
        const thresholdVal = status === 'critical' ? thresholdConfig.critical : thresholdConfig.warning;
        const alertItem: LiveAlertItem = {
          id: `alert-${now}-${sensor}-${Math.random().toString(36).substring(2, 6)}`,
          timestamp: currentPoint.time,
          sensor,
          sensorName: thresholdConfig.name,
          level: status,
          value: val,
          threshold: thresholdVal,
          unit: thresholdConfig.unit,
          message: `${thresholdConfig.name} breached ${status} threshold (${val} ${thresholdConfig.unit} >= ${thresholdVal} ${thresholdConfig.unit})`,
        };
        newAlerts.push(alertItem);
        lastAlertTimesRef.current[sensor] = now;
      }

      lastKnownStatusesRef.current[sensor] = status;
    });

    if (newAlerts.length > 0) {
      setAlerts((prev) => [...newAlerts, ...prev].slice(0, 25)); // Keep last 25 alerts
    }
  }, [sensorStatuses, currentPoint, thresholds]);

  // 4. Tick function for generating next reading
  const tick = useCallback(
    (overrideAnomaly?: boolean) => {
      const injectAnomaly = overrideAnomaly ?? anomalyModeRef.current;
      setReadings((prev) => {
        const lastPoint = prev.length > 0 ? prev[prev.length - 1] : null;
        const nextPoint = generateNextTelemetryPoint(
          lastPoint,
          machineId,
          injectAnomaly
        );

        const nextReadings = [...prev, nextPoint];
        if (nextReadings.length > MAX_BUFFER_POINTS) {
          return nextReadings.slice(nextReadings.length - MAX_BUFFER_POINTS);
        }
        return nextReadings;
      });
      setLastUpdated(new Date().toLocaleTimeString());
    },
    [machineId]
  );

  // 5. Streaming Interval Effect with safe cleanup
  useEffect(() => {
    if (!isStreaming) return;

    const intervalId = window.setInterval(() => {
      tick();
    }, sampleIntervalMs);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [isStreaming, sampleIntervalMs, tick]);

  // 6. Sensor Statistics Calculation
  const stats = useMemo<Record<SensorType, SensorStats>>(() => {
    const calculateStat = (
      values: number[],
      currentVal: number,
      prevVal: number,
      status: SensorHealthStatus
    ): SensorStats => {
      if (values.length === 0) {
        return { current: currentVal, min: currentVal, max: currentVal, avg: currentVal, delta: 0, status };
      }
      const min = Math.min(...values);
      const max = Math.max(...values);
      const avg = +(values.reduce((a, b) => a + b, 0) / values.length).toFixed(2);
      const delta = +(currentVal - prevVal).toFixed(2);
      return { current: currentVal, min, max, avg, delta, status };
    };

    const vibs = readings.map((r) => r.vibration);
    const temps = readings.map((r) => r.temperature);
    const rpms = readings.map((r) => r.rpm);
    const acs = readings.map((r) => r.acoustic);

    const prevVib = previousPoint ? previousPoint.vibration : currentPoint.vibration;
    const prevTemp = previousPoint ? previousPoint.temperature : currentPoint.temperature;
    const prevRpm = previousPoint ? previousPoint.rpm : currentPoint.rpm;
    const prevAc = previousPoint ? previousPoint.acoustic : currentPoint.acoustic;

    return {
      vibration: calculateStat(vibs, currentPoint.vibration, prevVib, sensorStatuses.vibration),
      temperature: calculateStat(temps, currentPoint.temperature, prevTemp, sensorStatuses.temperature),
      rpm: calculateStat(rpms, currentPoint.rpm, prevRpm, sensorStatuses.rpm),
      acoustic: calculateStat(acs, currentPoint.acoustic, prevAc, sensorStatuses.acoustic),
    };
  }, [readings, currentPoint, previousPoint, sensorStatuses]);

  // Control Functions
  const toggleStreaming = useCallback(() => {
    setIsStreaming((prev) => !prev);
  }, []);

  const toggleAnomalyMode = useCallback(() => {
    const nextAnomaly = !anomalyMode;
    setAnomalyMode(nextAnomaly);
    anomalyModeRef.current = nextAnomaly;

    // Emit immediate deterministic sample when streaming so anomaly/recovery
    // feedback is visible right away (respects paused state when !isStreaming)
    if (isStreaming) {
      tick(nextAnomaly);
    }
  }, [anomalyMode, isStreaming, tick]);

  const updateThreshold = useCallback(
    (sensor: SensorType, key: 'warning' | 'critical', value: number) => {
      setThresholds((prev) => {
        const currentConfig = prev[sensor];
        const validation = validateThresholdValue(currentConfig, key, value);
        if (!validation.valid) {
          return prev;
        }

        const updated: SensorThresholds = {
          ...prev,
          [sensor]: {
            ...currentConfig,
            [key]: validation.value,
          },
        };
        saveThresholds(machineId, updated);
        return updated;
      });
    },
    [machineId]
  );

  const resetThresholdsToDefault = useCallback(() => {
    const defaults = getDefaultThresholdsForMachine(machineId);
    setThresholds(defaults);
    try {
      localStorage.removeItem(`${THRESHOLD_STORAGE_PREFIX}${machineId}`);
    } catch {
      // Ignore storage errors
    }
  }, [machineId]);

  const clearAlerts = useCallback(() => {
    setAlerts([]);
  }, []);

  const clearBuffer = useCallback(() => {
    setReadings(generateInitialHistory(machineId, 12));
    setLastUpdated(new Date().toLocaleTimeString());
  }, [machineId]);

  return {
    readings,
    currentPoint,
    previousPoint,
    thresholds,
    stats,
    sensorStatuses,
    overallMachineStatus,
    alerts,
    lastUpdated,
    isStreaming,
    sampleIntervalMs,
    anomalyMode,
    toggleStreaming,
    setSampleIntervalMs,
    toggleAnomalyMode,
    updateThreshold,
    resetThresholdsToDefault,
    clearAlerts,
    clearBuffer,
  };
}
