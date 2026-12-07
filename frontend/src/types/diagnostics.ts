import type { Machine, MachineStatus } from './index';
import type {
  LiveTelemetryPoint,
  SensorHealthStatus,
  SensorThresholds,
  SensorType,
} from './telemetry';

export type HealthCategory = 'Healthy' | 'Warning' | 'Critical';

export interface SensorContribution {
  sensor: SensorType;
  label: string;
  value: number;
  unit: string;
  warningThreshold: number;
  criticalThreshold: number;
  weight: number; // 0 to 1, summing to 1 across all 4 sensors
  sensorHealth: number; // 0 to 100 individual channel health
  penalty: number; // Weighted deduction from 100
  status: SensorHealthStatus;
  rationale: string;
}

export interface HealthScoreBreakdown {
  machineId: string;
  score: number; // Clamped integer 0–100 (final reconciled score)
  weightedScore: number; // Exact weighted sensor score before safety guardrail cap
  guardrailCap: number | null; // 78 for Warning cap, 48 for Critical cap, or null
  guardrailDeduction: number; // Points deducted by safety guardrail (weightedScore - score)
  guardrailReason: string | null;
  category: HealthCategory;
  status: MachineStatus;
  contributions: SensorContribution[];
  summaryExplanation: string;
  dominantFactor: string;
  evaluatedAt: string;
  methodologyVersion: string;
}

export type FaultCategoryId =
  | 'bearing_degradation'
  | 'imbalance_vibration'
  | 'motor_overheating'
  | 'shaft_misalignment'
  | 'abnormal_acoustic';

export type FaultSeverity = 'Warning' | 'Critical';

export type MaintenanceUrgency =
  | 'Immediate (Stop & Inspect)'
  | 'High (Within 24–48 hrs)'
  | 'Scheduled (Next Maintenance Window)';

export interface MaintenanceRecommendation {
  id: string;
  action: string;
  urgency: MaintenanceUrgency;
  severity: FaultSeverity;
  targetComponent: string;
  details: string;
}

export interface RootCauseAnalysis {
  triggerSensor: string;
  thresholdCrossed: string;
  supportingReadings: string[];
  observedAbnormality: string;
  possibleMechanicalCauses: string[];
  nextStep: string;
}

export interface ContributingSensorReading {
  sensor: SensorType;
  label: string;
  reading: string;
  threshold: string;
  status: SensorHealthStatus;
}

export interface DetectedFault {
  id: string;
  faultType: FaultCategoryId;
  faultName: string;
  severity: FaultSeverity;
  machineId: string;
  machineName: string;
  confidence: number; // 0–100 deterministic rule confidence
  contributingSensors: ContributingSensorReading[];
  explanation: string;
  rootCause: RootCauseAnalysis;
  recommendation: MaintenanceRecommendation;
  detectedAt: string;
  isRuleBasedDemo: true;
}

export interface FaultHistoryEntry {
  id: string;
  timestamp: string;
  machineId: string;
  machineName: string;
  faultType: FaultCategoryId;
  faultName: string;
  severity: FaultSeverity;
  confidence: number;
  triggerSummary: string;
}

export interface MachineDiagnosticSnapshot {
  machine: Machine;
  reading: LiveTelemetryPoint;
  thresholds: SensorThresholds;
  health: HealthScoreBreakdown;
  faults: DetectedFault[];
  healthRank: number; // 1 = best, N = worst
  isWorstPerforming: boolean;
}
