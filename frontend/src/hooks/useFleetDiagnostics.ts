import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { DEMO_MACHINES } from '../data/mockData';
import type { LiveTelemetryPoint, SensorThresholds } from '../types/telemetry';
import type {
  FaultHistoryEntry,
  MachineDiagnosticSnapshot,
} from '../types/diagnostics';
import {
  generateInitialHistory,
  generateNextTelemetryPoint,
  loadSavedThresholds,
} from '../services/telemetrySimulator';
import { calculateMachineHealth } from '../services/healthScoringEngine';
import { detectMachineFaults } from '../services/faultDetectionEngine';

export type DiagnosticScenario =
  | 'default_fleet'
  | 'all_nominal'
  | 'inject_overheating'
  | 'inject_bearing'
  | 'inject_multi_critical';

interface FleetMachineState {
  reading: LiveTelemetryPoint;
  previousScore: number | null;
  thresholds: SensorThresholds;
}

const STREAM_INTERVAL_MS = 2500;
const MAX_HISTORY_ENTRIES = 30;

function createInitialFleetState(): Record<string, FleetMachineState> {
  const initial: Record<string, FleetMachineState> = {};
  DEMO_MACHINES.forEach((m) => {
    const hist = generateInitialHistory(m.id, 6);
    const reading = hist[hist.length - 1];
    const thresholds = loadSavedThresholds(m.id);
    initial[m.id] = {
      reading,
      previousScore: null,
      thresholds,
    };
  });
  return initial;
}

function applyScenarioOverride(
  machineId: string,
  reading: LiveTelemetryPoint,
  scenario: DiagnosticScenario,
  targetMachineId?: string
): LiveTelemetryPoint {
  if (scenario === 'default_fleet') return reading;

  if (scenario === 'all_nominal') {
    const rated =
      DEMO_MACHINES.find((m) => m.id === machineId)?.ratedSpeedRpm || 1500;
    return {
      ...reading,
      vibration: 1.65,
      vibrationPeak: 2.35,
      temperature: 44.5,
      acoustic: 63.2,
      rpm: Math.round(rated * 0.99),
      isAnomaly: false,
    };
  }

  // Apply fault test scenarios to the focused target machine (defaults to Motor 01 if unspecified)
  const effectiveTarget = targetMachineId || 'DEMO-MTR-01';
  if (machineId !== effectiveTarget) return reading;

  const rated =
    DEMO_MACHINES.find((m) => m.id === machineId)?.ratedSpeedRpm || 1500;

  if (scenario === 'inject_overheating') {
    return {
      ...reading,
      temperature: 82.4, // Exceeds 80°C critical
      isAnomaly: true,
    };
  }

  if (scenario === 'inject_bearing') {
    return {
      ...reading,
      vibration: 4.15, // Warning (<4.5)
      vibrationPeak: 6.22,
      acoustic: 82.6, // Warning (<85)
      temperature: 61.5,
      isAnomaly: true,
    };
  }

  // inject_multi_critical
  return {
    ...reading,
    vibration: 5.85,
    vibrationPeak: 8.65,
    temperature: 84.2,
    acoustic: 88.4,
    rpm: Math.round(rated * 1.045),
    isAnomaly: true,
  };
}

export function useFleetDiagnostics(focusedMachineId?: string) {
  const [fleetMap, setFleetMap] = useState<Record<string, FleetMachineState>>(
    createInitialFleetState
  );
  const [isStreaming, setIsStreaming] = useState<boolean>(true);
  const [scenario, setScenario] = useState<DiagnosticScenario>('default_fleet');
  const [faultHistory, setFaultHistory] = useState<FaultHistoryEntry[]>([]);
  const lastFaultKeysRef = useRef<Set<string>>(new Set());

  // Sync thresholds if modified in Live Monitoring tab/localStorage
  useEffect(() => {
    const syncThresholds = () => {
      setFleetMap((prev) => {
        const next: Record<string, FleetMachineState> = {};
        DEMO_MACHINES.forEach((m) => {
          const existing = prev[m.id];
          if (existing) {
            next[m.id] = {
              ...existing,
              thresholds: loadSavedThresholds(m.id),
            };
          }
        });
        return next;
      });
    };

    window.addEventListener('storage', syncThresholds);
    window.addEventListener('vigilant-thresholds-updated', syncThresholds);
    return () => {
      window.removeEventListener('storage', syncThresholds);
      window.removeEventListener('vigilant-thresholds-updated', syncThresholds);
    };
  }, []);

  // Periodic telemetry update across all 3 fleet machines
  const stepFleet = useCallback(() => {
    setFleetMap((prev) => {
      const next: Record<string, FleetMachineState> = {};
      DEMO_MACHINES.forEach((m) => {
        const curr = prev[m.id];
        const prevHealth = calculateMachineHealth({
          machine: m,
          reading: curr.reading,
          thresholds: curr.thresholds,
        });
        const nextReading = generateNextTelemetryPoint(curr.reading, m.id, false);
        next[m.id] = {
          reading: nextReading,
          previousScore: prevHealth.score,
          thresholds: curr.thresholds,
        };
      });
      return next;
    });
  }, []);

  useEffect(() => {
    if (!isStreaming) return;
    const timer = window.setInterval(stepFleet, STREAM_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isStreaming, stepFleet]);

  // Compute deterministic diagnostic snapshots for all 3 machines
  const snapshots = useMemo<MachineDiagnosticSnapshot[]>(() => {
    const evaluated = DEMO_MACHINES.map((machine) => {
      const state = fleetMap[machine.id];
      const effectiveReading = applyScenarioOverride(
        machine.id,
        state.reading,
        scenario,
        focusedMachineId
      );

      const health = calculateMachineHealth({
        machine,
        reading: effectiveReading,
        thresholds: state.thresholds,
        previousScore: scenario === 'default_fleet' ? state.previousScore : null,
      });

      const faults = detectMachineFaults({
        machine,
        reading: effectiveReading,
        thresholds: state.thresholds,
      });

      return {
        machine,
        reading: effectiveReading,
        thresholds: state.thresholds,
        health,
        faults,
      };
    });

    // Rank machines from highest health (1) to lowest health (N)
    const sortedByHealth = [...evaluated].sort((a, b) => {
      if (a.health.score !== b.health.score) {
        return b.health.score - a.health.score;
      }
      // Tie-breaker: fewer active faults ranks better
      return a.faults.length - b.faults.length;
    });

    const bestItem = sortedByHealth[0];
    const worstItem = sortedByHealth[sortedByHealth.length - 1];
    const hasStrictlyLowerMachine =
      Boolean(bestItem && worstItem) &&
      (worstItem.health.score < bestItem.health.score ||
        worstItem.faults.length > bestItem.faults.length);

    return evaluated.map((item) => {
      // Standard competition ranking: identical score & fault count share the same rank
      const rank =
        sortedByHealth.findIndex(
          (s) =>
            s.health.score === item.health.score &&
            s.faults.length === item.faults.length
        ) + 1;
      const isWorstPerforming =
        hasStrictlyLowerMachine &&
        item.machine.id === worstItem.machine.id;

      return {
        ...item,
        healthRank: rank,
        isWorstPerforming,
      };
    });
  }, [fleetMap, scenario, focusedMachineId]);

  // Record newly detected fault signatures into recent history
  useEffect(() => {
    const activeFaults = snapshots.flatMap((s) => s.faults);
    const currentSignatureSet = new Set(
      activeFaults.map((f) => `${f.id}:${f.severity}`)
    );

    const newlyEntered: FaultHistoryEntry[] = [];
    activeFaults.forEach((f) => {
      const sig = `${f.id}:${f.severity}`;
      if (!lastFaultKeysRef.current.has(sig)) {
        newlyEntered.push({
          id: `hist-${f.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: f.detectedAt,
          machineId: f.machineId,
          machineName: f.machineName,
          faultType: f.faultType,
          faultName: f.faultName,
          severity: f.severity,
          confidence: f.confidence,
          triggerSummary: f.rootCause.thresholdCrossed,
        });
      }
    });

    lastFaultKeysRef.current = currentSignatureSet;

    if (newlyEntered.length > 0) {
      setFaultHistory((prev) => [...newlyEntered, ...prev].slice(0, MAX_HISTORY_ENTRIES));
    }
  }, [snapshots]);

  const toggleStreaming = useCallback(() => {
    setIsStreaming((prev) => !prev);
  }, []);

  const clearFaultHistory = useCallback(() => {
    setFaultHistory([]);
  }, []);

  const allActiveFaults = useMemo(
    () => snapshots.flatMap((s) => s.faults),
    [snapshots]
  );

  const worstMachine = useMemo(
    () =>
      snapshots.find((s) => s.isWorstPerforming) ||
      [...snapshots].sort((a, b) => a.health.score - b.health.score)[0],
    [snapshots]
  );

  return {
    snapshots,
    allActiveFaults,
    worstMachine,
    faultHistory,
    isStreaming,
    scenario,
    setScenario,
    toggleStreaming,
    clearFaultHistory,
  };
}
