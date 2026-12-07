import { createContext } from 'react';
import type {
  DetectedFault,
  FaultHistoryEntry,
  MachineDiagnosticSnapshot,
} from '../types/diagnostics';
import type { DiagnosticScenario } from '../hooks/useFleetDiagnostics';

export interface FleetDiagnosticsContextValue {
  snapshots: MachineDiagnosticSnapshot[];
  allActiveFaults: DetectedFault[];
  worstMachine: MachineDiagnosticSnapshot | undefined;
  faultHistory: FaultHistoryEntry[];
  isStreaming: boolean;
  scenario: DiagnosticScenario;
  setScenario: (scenario: DiagnosticScenario) => void;
  toggleStreaming: () => void;
  clearFaultHistory: () => void;
}

export const FleetDiagnosticsContext =
  createContext<FleetDiagnosticsContextValue | null>(null);
