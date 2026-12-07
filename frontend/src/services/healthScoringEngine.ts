import type { Machine } from '../types';
import type {
  LiveTelemetryPoint,
  SensorHealthStatus,
  SensorThresholds,
  SensorType,
} from '../types/telemetry';
import type {
  HealthCategory,
  HealthScoreBreakdown,
  SensorContribution,
} from '../types/diagnostics';
import { evaluateSensorStatus } from './telemetrySimulator';

/**
 * VIGILANT Weighted Rule-Based Health Scoring Methodology (v1.0)
 * ----------------------------------------------------------------
 * Designed as an explainable baseline engine prior to ML model deployment
 * (Milestone 3). Every input sensor maps deterministically to a [0, 100]
 * channel sub-score using configured Warning (W) and Critical (C) thresholds,
 * then aggregates via domain-calibrated engineering weights:
 *
 *   - Vibration RMS Velocity : 40% (primary ISO 10816 mechanical fault indicator)
 *   - Surface Temperature    : 25% (thermal overload, lubrication & winding stress)
 *   - Acoustic Sound Level   : 20% (early raceway cavitation / ultrasonic friction)
 *   - Motor Operating Speed  : 15% (slip / overspeed torque instability)
 *
 * Piecewise Linear Sub-Score Curve (Upper-Limit Channels):
 *   - Nominal Band (<= 0.75 * W) : 100 pts (optimal operating margin)
 *   - Pre-Warning  (0.75*W .. W) : 100 -> 80 pts (gradual margin consumption)
 *   - Warning Band (W .. C)      : 74  -> 38 pts (non-nominal degradation)
 *   - Critical Band (> C)        : 38  ->  0 pts (zero at 2*C - W)
 *
 * Safety Consistency Guardrails:
 *   - Any single sensor in Critical state caps total score <= 48 ('Critical').
 *   - Any single sensor in Warning state (with none Critical) caps total score <= 78 ('Warning').
 *   - Final score is clamped strictly within [0, 100].
 */

export const HEALTH_WEIGHTS: Record<SensorType, number> = {
  vibration: 0.4,
  temperature: 0.25,
  acoustic: 0.2,
  rpm: 0.15,
};

export const METHODOLOGY_VERSION = 'ISO-10816-Weighted-Rule-v1.0';

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

/**
 * Compute piecewise linear sub-score [0..100] for upper-bounded telemetry
 * channels (vibration, temperature, acoustic).
 */
function scoreUpperBoundedSensor(
  value: number,
  warning: number,
  critical: number
): number {
  const safeValue = Math.max(0, value);
  const nominalCeiling = warning * 0.75;

  if (safeValue <= nominalCeiling) {
    return 100;
  }

  if (safeValue < warning) {
    const span = Math.max(warning - nominalCeiling, 0.001);
    const ratio = (safeValue - nominalCeiling) / span;
    return 100 - ratio * 20; // 100 down to 80
  }

  if (safeValue < critical) {
    const span = Math.max(critical - warning, 0.001);
    const ratio = (safeValue - warning) / span;
    return 74 - ratio * 36; // 74 down to 38
  }

  const overSpan = Math.max(critical - warning, 0.1);
  const overRatio = (safeValue - critical) / overSpan;
  return clamp(38 - overRatio * 38, 0, 38);
}

/**
 * Compute sub-score [0..100] for motor RPM accounting for both overspeed
 * thresholds (warning/critical) and excessive negative slip below rated RPM.
 */
function scoreRpmSensor(
  rpm: number,
  ratedRpm: number,
  warning: number,
  critical: number
): number {
  const safeRpm = Math.max(0, rpm);

  // Overspeed threshold breach
  if (safeRpm >= critical) {
    const overSpan = Math.max(critical - warning, 10);
    return clamp(38 - ((safeRpm - critical) / overSpan) * 38, 0, 38);
  }
  if (safeRpm >= warning) {
    const span = Math.max(critical - warning, 1);
    return 74 - ((safeRpm - warning) / span) * 36;
  }

  // Excessive under-speed / heavy mechanical slip (>2.5% drop below rated)
  // Kept within [80..100] while RPM remains below overspeed threshold so normal-band
  // channels never independently force a false Warning category without an active fault.
  const safeRated = Math.max(ratedRpm, 1);
  const slipRatio = Math.max(0, (safeRated - safeRpm) / safeRated);

  if (slipRatio <= 0.025) {
    // Normal induction motor slip (0% to 2.5%) -> 100 down to 92
    return 100 - (slipRatio / 0.025) * 8;
  }
  if (slipRatio <= 0.1) {
    // Elevated load slip (2.5% to 10%) -> 92 down to 80
    return 92 - ((slipRatio - 0.025) / 0.075) * 12;
  }
  return 80;
}

export function classifyHealthCategory(score: number): HealthCategory {
  if (score >= 80) return 'Healthy';
  if (score >= 50) return 'Warning';
  return 'Critical';
}

function formatChannelValue(sensor: SensorType, val: number): string {
  if (sensor === 'vibration') return val.toFixed(2);
  if (sensor === 'rpm') return Math.round(val).toString();
  return val.toFixed(1);
}

function buildChannelRationale(
  sensor: SensorType,
  value: number,
  unit: string,
  warning: number,
  critical: number,
  status: SensorHealthStatus
): string {
  const formatted = formatChannelValue(sensor, value);
  if (status === 'critical') {
    return `Exceeded critical limit (${formatted} >= ${critical} ${unit}); heavy penalty applied.`;
  }
  if (status === 'warning') {
    return `Above warning limit (${formatted} >= ${warning} ${unit}); elevated degradation impact.`;
  }
  return `Within safe operating envelope (${formatted} < ${warning} ${unit} warning).`;
}

export interface CalculateHealthOptions {
  machine: Machine;
  reading: LiveTelemetryPoint;
  thresholds: SensorThresholds;
  previousScore?: number | null;
}

/**
 * Evaluate overall health score [0..100] and explainable weighted contributions
 * from the machine's current telemetry reading and active thresholds.
 */
export function calculateMachineHealth({
  machine,
  reading,
  thresholds,
  previousScore = null,
}: CalculateHealthOptions): HealthScoreBreakdown {
  const sensorInputs: { sensor: SensorType; label: string; value: number; subScore: number }[] = [
    {
      sensor: 'vibration',
      label: 'Vibration RMS',
      value: reading.vibration,
      subScore: scoreUpperBoundedSensor(
        reading.vibration,
        thresholds.vibration.warning,
        thresholds.vibration.critical
      ),
    },
    {
      sensor: 'temperature',
      label: 'Surface Temperature',
      value: reading.temperature,
      subScore: scoreUpperBoundedSensor(
        reading.temperature,
        thresholds.temperature.warning,
        thresholds.temperature.critical
      ),
    },
    {
      sensor: 'acoustic',
      label: 'Acoustic Level',
      value: reading.acoustic,
      subScore: scoreUpperBoundedSensor(
        reading.acoustic,
        thresholds.acoustic.warning,
        thresholds.acoustic.critical
      ),
    },
    {
      sensor: 'rpm',
      label: 'Motor Speed',
      value: reading.rpm,
      subScore: scoreRpmSensor(
        reading.rpm,
        machine.ratedSpeedRpm,
        thresholds.rpm.warning,
        thresholds.rpm.critical
      ),
    },
  ];

  const contributions: SensorContribution[] = sensorInputs.map((item) => {
    const cfg = thresholds[item.sensor];
    const weight = HEALTH_WEIGHTS[item.sensor];
    const roundedSubScore = Math.round(clamp(item.subScore, 0, 100));
    const penalty = +((100 - roundedSubScore) * weight).toFixed(1);
    const status = evaluateSensorStatus(item.value, cfg);

    return {
      sensor: item.sensor,
      label: item.label,
      value: item.value,
      unit: cfg.unit,
      warningThreshold: cfg.warning,
      criticalThreshold: cfg.critical,
      weight,
      sensorHealth: roundedSubScore,
      penalty,
      status,
      rationale: buildChannelRationale(
        item.sensor,
        item.value,
        cfg.unit,
        cfg.warning,
        cfg.critical,
        status
      ),
    };
  });

  const weightedScore = Math.round(
    clamp(
      contributions.reduce((sum, c) => sum + c.sensorHealth * c.weight, 0),
      0,
      100
    )
  );

  const criticalChannels = contributions.filter((c) => c.status === 'critical');
  const warningChannels = contributions.filter((c) => c.status === 'warning');

  let guardrailCap: number | null = null;
  let guardrailReason: string | null = null;
  let cappedScore = weightedScore;

  if (criticalChannels.length > 0 && weightedScore > 48) {
    guardrailCap = 48;
    cappedScore = 48;
    guardrailReason = `Critical safety cap (<= 48) applied due to critical breach in ${criticalChannels.map((c) => c.label).join(', ')}.`;
  } else if (warningChannels.length > 0 && weightedScore > 78) {
    guardrailCap = 78;
    cappedScore = 78;
    guardrailReason = `Warning safety cap (<= 78) applied due to warning breach in ${warningChannels.map((c) => c.label).join(', ')}.`;
  }

  const score = Math.round(clamp(cappedScore, 0, 100));
  const guardrailDeduction = Math.max(0, weightedScore - score);
  const category = classifyHealthCategory(score);
  const status =
    category === 'Critical' ? 'critical' : category === 'Warning' ? 'warning' : 'healthy';

  // Identify largest penalty contributor
  const sortedByPenalty = [...contributions].sort((a, b) => b.penalty - a.penalty);
  const topDriver = sortedByPenalty[0];
  const penalizedChannels = sortedByPenalty.filter((c) => c.status !== 'normal');

  const dominantFactor =
    topDriver && topDriver.penalty > 0.5
      ? `${topDriver.label} (-${topDriver.penalty.toFixed(1)} pts)`
      : 'All channels nominal';

  let deltaNote = '';
  if (typeof previousScore === 'number' && previousScore !== score) {
    const diff = score - previousScore;
    deltaNote = ` (${diff > 0 ? `+${diff}` : diff} pts from prior frame)`;
  }

  let summaryExplanation: string;
  if (penalizedChannels.length > 0) {
    const reasons = penalizedChannels
      .map(
        (c) =>
          `${c.label} at ${formatChannelValue(c.sensor, c.value)} ${c.unit} (-${c.penalty.toFixed(1)} pts)`
      )
      .join(', ');
    const guardrailNote =
      guardrailDeduction > 0
        ? ` Weighted subtotal ${weightedScore} was capped to ${score} (-${guardrailDeduction} pt ${guardrailCap === 48 ? 'critical' : 'warning'} safety guardrail).`
        : '';
    summaryExplanation = `Score evaluated at ${score}/100 (${category})${deltaNote} due to threshold exceedances in ${reasons}.${guardrailNote}`;
  } else if (topDriver && topDriver.penalty >= 2) {
    summaryExplanation = `Score is ${score}/100 (${category})${deltaNote}. All sensors are below warning limits; minor margin reduction from ${topDriver.label} (${formatChannelValue(topDriver.sensor, topDriver.value)} ${topDriver.unit}).`;
  } else {
    summaryExplanation = `Score is ${score}/100 (${category})${deltaNote}. All four telemetry channels are operating cleanly within nominal ISO boundaries.`;
  }

  return {
    machineId: machine.id,
    score,
    weightedScore,
    guardrailCap,
    guardrailDeduction,
    guardrailReason,
    category,
    status,
    contributions,
    summaryExplanation,
    dominantFactor,
    evaluatedAt: reading.fullTimestamp,
    methodologyVersion: METHODOLOGY_VERSION,
  };
}
