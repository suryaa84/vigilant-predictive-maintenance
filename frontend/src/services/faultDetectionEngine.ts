import type { Machine } from '../types';
import type { LiveTelemetryPoint, SensorThresholds, SensorHealthStatus } from '../types/telemetry';
import type {
  ContributingSensorReading,
  DetectedFault,
  FaultCategoryId,
  FaultSeverity,
  MaintenanceRecommendation,
  MaintenanceUrgency,
} from '../types/diagnostics';
import { evaluateSensorStatus } from './telemetrySimulator';

export interface FaultRuleDefinition {
  id: FaultCategoryId;
  name: string;
  triggerSummary: string;
  mechanicalFocus: string;
}

/**
 * Reference catalog of rule-based diagnostic categories evaluated in Milestone 2.
 * Future milestones will augment or replace these thresholds with FFT & ML models.
 */
export const SUPPORTED_FAULT_RULES: FaultRuleDefinition[] = [
  {
    id: 'bearing_degradation',
    name: 'Bearing Degradation',
    triggerSummary: 'Co-occurring Vibration RMS exceedance & elevated Acoustic dB',
    mechanicalFocus: 'Rolling elements, raceway fatigue, or lubrication starvation',
  },
  {
    id: 'imbalance_vibration',
    name: 'Excessive Vibration / Rotor Imbalance',
    triggerSummary: 'Vibration RMS velocity exceeds ISO 10816-3 warning/critical limits',
    mechanicalFocus: 'Mass eccentricity, rotor build-up, or structural looseness',
  },
  {
    id: 'motor_overheating',
    name: 'Motor Overheating',
    triggerSummary: 'Drive-end surface temperature breaches NEMA thermal threshold',
    mechanicalFocus: 'Cooling airflow restriction, winding overload, or bearing friction heat',
  },
  {
    id: 'shaft_misalignment',
    name: 'Shaft Misalignment',
    triggerSummary: 'Elevated Vibration RMS paired with speed slip/overspeed & thermal rise',
    mechanicalFocus: 'Angular or parallel coupling offset under operating torque',
  },
  {
    id: 'abnormal_acoustic',
    name: 'Abnormal Acoustic Activity',
    triggerSummary: 'Airborne acoustic pressure crosses OSHA / ultrasonic warning limit',
    mechanicalFocus: 'Fluid cavitation, high-frequency friction, or micro-impacts',
  },
];

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

/**
 * Deterministic rule-based confidence estimator [55..98].
 * Scales cleanly with exceedance margin above warning/critical thresholds and
 * corroborating multi-sensor evidence (not an ML probability).
 */
function computeRuleConfidence(
  primaryRatioAboveWarn: number,
  corroboratingCount: number,
  isCritical: boolean
): number {
  const base = isCritical ? 82 : 66;
  const marginBoost = clamp(primaryRatioAboveWarn * 14, 0, 14);
  const corroborationBoost = clamp(corroboratingCount * 4, 0, 12);
  return Math.round(clamp(base + marginBoost + corroborationBoost, 55, 98));
}

function getUrgency(severity: FaultSeverity, multiSensorCorroborated: boolean): MaintenanceUrgency {
  if (severity === 'Critical') return 'Immediate (Stop & Inspect)';
  if (multiSensorCorroborated) return 'High (Within 24–48 hrs)';
  return 'Scheduled (Next Maintenance Window)';
}

function makeReadingChip(
  sensor: 'vibration' | 'temperature' | 'rpm' | 'acoustic',
  label: string,
  valStr: string,
  limitStr: string,
  status: SensorHealthStatus
): ContributingSensorReading {
  return {
    sensor,
    label,
    reading: valStr,
    threshold: limitStr,
    status,
  };
}

export interface DetectFaultsOptions {
  machine: Machine;
  reading: LiveTelemetryPoint;
  thresholds: SensorThresholds;
}

/**
 * Evaluate current machine telemetry against deterministic diagnostic rules.
 * Returns an empty array when all readings are within normal operating boundaries.
 */
export function detectMachineFaults({
  machine,
  reading,
  thresholds,
}: DetectFaultsOptions): DetectedFault[] {
  const faults: DetectedFault[] = [];

  const vibStatus = evaluateSensorStatus(reading.vibration, thresholds.vibration);
  const tempStatus = evaluateSensorStatus(reading.temperature, thresholds.temperature);
  const rpmStatus = evaluateSensorStatus(reading.rpm, thresholds.rpm);
  const acousticStatus = evaluateSensorStatus(reading.acoustic, thresholds.acoustic);

  const vibWarn = thresholds.vibration.warning;
  const vibCrit = thresholds.vibration.critical;
  const tempWarn = thresholds.temperature.warning;
  const tempCrit = thresholds.temperature.critical;
  const rpmWarn = thresholds.rpm.warning;
  const rpmCrit = thresholds.rpm.critical;
  const acWarn = thresholds.acoustic.warning;
  const acCrit = thresholds.acoustic.critical;

  const slipPercent =
    machine.ratedSpeedRpm > 0
      ? ((machine.ratedSpeedRpm - reading.rpm) / machine.ratedSpeedRpm) * 100
      : 0;
  const significantSlipOrOverspeed =
    rpmStatus !== 'normal' || slipPercent >= 2.5;

  const vibMargin = Math.max(0, (reading.vibration - vibWarn) / Math.max(vibCrit - vibWarn, 0.1));
  const tempMargin = Math.max(0, (reading.temperature - tempWarn) / Math.max(tempCrit - tempWarn, 1));
  const acMargin = Math.max(0, (reading.acoustic - acWarn) / Math.max(acCrit - acWarn, 1));

  // 1. Bearing Degradation: High vibration coupled with elevated acoustic emissions (or severe vibration + mild thermal/acoustic stress)
  if (
    (vibStatus !== 'normal' && acousticStatus !== 'normal') ||
    (vibStatus === 'critical' && reading.acoustic >= acWarn * 0.94)
  ) {
    const isCritical = vibStatus === 'critical' || acousticStatus === 'critical';
    const severity: FaultSeverity = isCritical ? 'Critical' : 'Warning';
    const confidence = computeRuleConfidence(
      Math.max(vibMargin, acMargin),
      tempStatus !== 'normal' ? 2 : 1,
      isCritical
    );

    const rec: MaintenanceRecommendation = {
      id: `rec-bearing-${machine.id}`,
      action: 'Inspect motor bearings and verify lubrication film integrity',
      urgency: getUrgency(severity, true),
      severity,
      targetComponent: 'Drive-End & Non-Drive Bearings',
      details:
        'Perform ultrasonic grease check, inspect bearing housing for spalling/pitting vibration, and verify radial play.',
    };

    faults.push({
      id: `${machine.id}-bearing_degradation`,
      faultType: 'bearing_degradation',
      faultName: 'Bearing Degradation',
      severity,
      machineId: machine.id,
      machineName: machine.name,
      confidence,
      contributingSensors: [
        makeReadingChip(
          'vibration',
          'Vibration RMS',
          `${reading.vibration.toFixed(2)} mm/s`,
          `${isCritical && vibStatus === 'critical' ? vibCrit : vibWarn} mm/s`,
          vibStatus
        ),
        makeReadingChip(
          'acoustic',
          'Acoustic Level',
          `${reading.acoustic.toFixed(1)} dB`,
          `${acousticStatus === 'critical' ? acCrit : acWarn} dB`,
          acousticStatus
        ),
      ],
      explanation: `Concurrent exceedance in vibration (${reading.vibration.toFixed(2)} mm/s) and acoustic emissions (${reading.acoustic.toFixed(1)} dB) matches rule-based rolling-element bearing distress signature.`,
      rootCause: {
        triggerSensor: 'Vibration RMS Velocity + Acoustic Sound Level',
        thresholdCrossed: `Vibration ${reading.vibration.toFixed(2)} >= ${vibWarn} mm/s AND Acoustic ${reading.acoustic.toFixed(1)} >= ${acWarn} dB`,
        supportingReadings: [
          `Peak vibration velocity: ${reading.vibrationPeak.toFixed(2)} mm/s`,
          `Surface housing temperature: ${reading.temperature.toFixed(1)} °C`,
        ],
        observedAbnormality:
          'Sensors report elevated broadband mechanical RMS velocity combined with high-frequency airborne acoustic energy.',
        possibleMechanicalCauses: [
          'Early outer-race or inner-race micro-spalling',
          'Lubricant contamination, grease starvation, or viscosity breakdown',
          'Increased bearing cage friction under radial load',
        ],
        nextStep: rec.action,
      },
      recommendation: rec,
      detectedAt: reading.fullTimestamp,
      isRuleBasedDemo: true,
    });
  }

  // 2. Excessive Vibration / Rotor Imbalance
  if (vibStatus !== 'normal') {
    const isCritical = vibStatus === 'critical';
    const severity: FaultSeverity = isCritical ? 'Critical' : 'Warning';
    const confidence = computeRuleConfidence(vibMargin, 0, isCritical);

    const rec: MaintenanceRecommendation = {
      id: `rec-imbalance-${machine.id}`,
      action: 'Check mounting and vibration sources; inspect rotor balance',
      urgency: getUrgency(severity, false),
      severity,
      targetComponent: 'Rotor Assembly & Baseplate Mounts',
      details:
        'Check foundation anchor bolt torque, inspect impeller/fan blades for material build-up, and schedule trim balancing.',
    };

    faults.push({
      id: `${machine.id}-imbalance_vibration`,
      faultType: 'imbalance_vibration',
      faultName: 'Excessive Vibration / Imbalance',
      severity,
      machineId: machine.id,
      machineName: machine.name,
      confidence,
      contributingSensors: [
        makeReadingChip(
          'vibration',
          'Vibration RMS',
          `${reading.vibration.toFixed(2)} mm/s`,
          `${isCritical ? vibCrit : vibWarn} mm/s`,
          vibStatus
        ),
      ],
      explanation: `Overall RMS velocity (${reading.vibration.toFixed(2)} mm/s) exceeded ISO 10816-3 ${severity.toLowerCase()} boundary (${isCritical ? vibCrit : vibWarn} mm/s).`,
      rootCause: {
        triggerSensor: 'Vibration RMS Velocity',
        thresholdCrossed: `${reading.vibration.toFixed(2)} mm/s >= ${isCritical ? vibCrit : vibWarn} mm/s (${severity})`,
        supportingReadings: [
          `Instantaneous peak velocity: ${reading.vibrationPeak.toFixed(2)} mm/s`,
          `Operating speed: ${reading.rpm} RPM`,
        ],
        observedAbnormality:
          'Sustained RMS velocity increase beyond ISO 10816-3 Class II acceptable zone.',
        possibleMechanicalCauses: [
          'Rotor mass imbalance caused by uneven wear or debris accumulation',
          'Loosened foundation anchor bolts or soft-foot frame distortion',
          'Coupling wear amplifying 1X synchronous shaft vibration',
        ],
        nextStep: rec.action,
      },
      recommendation: rec,
      detectedAt: reading.fullTimestamp,
      isRuleBasedDemo: true,
    });
  }

  // 3. Motor Overheating
  if (tempStatus !== 'normal') {
    const isCritical = tempStatus === 'critical';
    const severity: FaultSeverity = isCritical ? 'Critical' : 'Warning';
    const confidence = computeRuleConfidence(
      tempMargin,
      vibStatus !== 'normal' ? 1 : 0,
      isCritical
    );

    const rec: MaintenanceRecommendation = {
      id: `rec-overheat-${machine.id}`,
      action: 'Inspect cooling and ventilation; verify motor load current',
      urgency: getUrgency(severity, vibStatus !== 'normal'),
      severity,
      targetComponent: 'Stator Housing, Cooling Fan & Airflow Shroud',
      details:
        'Clear dust/debris from cooling fins and intake louvers, confirm external fan rotation, and check 3-phase current balance.',
    };

    faults.push({
      id: `${machine.id}-motor_overheating`,
      faultType: 'motor_overheating',
      faultName: 'Motor Overheating',
      severity,
      machineId: machine.id,
      machineName: machine.name,
      confidence,
      contributingSensors: [
        makeReadingChip(
          'temperature',
          'Surface Temp',
          `${reading.temperature.toFixed(1)} °C`,
          `${isCritical ? tempCrit : tempWarn} °C`,
          tempStatus
        ),
      ],
      explanation: `Bearing housing / stator surface temperature reached ${reading.temperature.toFixed(1)} °C, exceeding the ${isCritical ? tempCrit : tempWarn} °C ${severity.toLowerCase()} limit.`,
      rootCause: {
        triggerSensor: 'Surface Temperature Thermocouple',
        thresholdCrossed: `${reading.temperature.toFixed(1)} °C >= ${isCritical ? tempCrit : tempWarn} °C (${severity})`,
        supportingReadings: [
          `Vibration RMS: ${reading.vibration.toFixed(2)} mm/s`,
          `Shaft Speed: ${reading.rpm} RPM`,
        ],
        observedAbnormality:
          'Thermal sensor indicates continuous heat buildup above nominal Class F steady-state envelope.',
        possibleMechanicalCauses: [
          'Obstructed cooling shroud, clogged heatsink fins, or damaged shaft cooling fan',
          'Sustained mechanical overload or elevated bearing friction torque',
          'Electrical phase imbalance increasing copper I²R losses',
        ],
        nextStep: rec.action,
      },
      recommendation: rec,
      detectedAt: reading.fullTimestamp,
      isRuleBasedDemo: true,
    });
  }

  // 4. Shaft Misalignment: High vibration paired with abnormal speed slip/overspeed or coupled thermal stress
  if (
    vibStatus !== 'normal' &&
    (significantSlipOrOverspeed || reading.temperature >= tempWarn * 0.88)
  ) {
    const isCritical = vibStatus === 'critical' && rpmStatus === 'critical';
    const severity: FaultSeverity = isCritical ? 'Critical' : 'Warning';
    const rpmMargin =
      rpmStatus !== 'normal'
        ? Math.max(0, (reading.rpm - rpmWarn) / Math.max(rpmCrit - rpmWarn, 5))
        : Math.max(0, (slipPercent - 2.5) / 5);
    const confidence = computeRuleConfidence(
      (vibMargin + rpmMargin) / 2,
      reading.temperature >= tempWarn * 0.88 ? 1 : 0,
      isCritical
    );

    const rec: MaintenanceRecommendation = {
      id: `rec-misalignment-${machine.id}`,
      action: 'Check shaft alignment and coupling elastomer condition',
      urgency: getUrgency(severity, true),
      severity,
      targetComponent: 'Drive Coupling & Shaft Train',
      details:
        'Perform laser shaft alignment check across horizontal/vertical planes and inspect flexible coupling insert for wear.',
    };

    const speedNote =
      rpmStatus !== 'normal'
        ? `Motor Speed ${reading.rpm} >= ${rpmWarn} RPM`
        : `High load slip (${slipPercent.toFixed(1)}% below ${machine.ratedSpeedRpm} RPM rated)`;

    faults.push({
      id: `${machine.id}-shaft_misalignment`,
      faultType: 'shaft_misalignment',
      faultName: 'Shaft Misalignment',
      severity,
      machineId: machine.id,
      machineName: machine.name,
      confidence,
      contributingSensors: [
        makeReadingChip(
          'vibration',
          'Vibration RMS',
          `${reading.vibration.toFixed(2)} mm/s`,
          `${vibWarn} mm/s`,
          vibStatus
        ),
        makeReadingChip(
          'rpm',
          'Motor Speed',
          `${reading.rpm} RPM`,
          rpmStatus !== 'normal' ? `${rpmWarn} RPM` : `Slip ${slipPercent.toFixed(1)}%`,
          rpmStatus
        ),
      ],
      explanation: `Elevated vibration (${reading.vibration.toFixed(2)} mm/s) alongside ${speedNote.toLowerCase()} and thermal rise (${reading.temperature.toFixed(1)} °C) indicates probable coupling/shaft train stress.`,
      rootCause: {
        triggerSensor: 'Vibration RMS + Optical Speed / Thermal Correlation',
        thresholdCrossed: `Vibration >= ${vibWarn} mm/s with ${speedNote}`,
        supportingReadings: [
          `Housing temperature: ${reading.temperature.toFixed(1)} °C`,
          `Rated shaft speed: ${machine.ratedSpeedRpm} RPM`,
        ],
        observedAbnormality:
          'Co-occurring axial/radial vibration elevation with speed deviation or coupling thermal dissipation.',
        possibleMechanicalCauses: [
          'Parallel or angular shaft misalignment between motor and driven load',
          'Thermal growth shifting shaft centerline during continuous load',
          'Deteriorated coupling spider/elastomer or worn keyway',
        ],
        nextStep: rec.action,
      },
      recommendation: rec,
      detectedAt: reading.fullTimestamp,
      isRuleBasedDemo: true,
    });
  }

  // 5. Abnormal Acoustic Activity
  if (acousticStatus !== 'normal') {
    const isCritical = acousticStatus === 'critical';
    const severity: FaultSeverity = isCritical ? 'Critical' : 'Warning';
    const confidence = computeRuleConfidence(acMargin, vibStatus !== 'normal' ? 1 : 0, isCritical);

    const rec: MaintenanceRecommendation = {
      id: `rec-acoustic-${machine.id}`,
      action: 'Investigate acoustic emission source & check for cavitation/rubbing',
      urgency: getUrgency(severity, vibStatus !== 'normal'),
      severity,
      targetComponent: 'Impeller / Bearing Seal / Enclosure',
      details:
        'Check suction pressure if pump asset, inspect shaft seals for dry rubbing, and perform localized acoustic stethoscope sweep.',
    };

    faults.push({
      id: `${machine.id}-abnormal_acoustic`,
      faultType: 'abnormal_acoustic',
      faultName: 'Abnormal Acoustic Activity',
      severity,
      machineId: machine.id,
      machineName: machine.name,
      confidence,
      contributingSensors: [
        makeReadingChip(
          'acoustic',
          'Acoustic Level',
          `${reading.acoustic.toFixed(1)} dB`,
          `${isCritical ? acCrit : acWarn} dB`,
          acousticStatus
        ),
      ],
      explanation: `Acoustic sound pressure level (${reading.acoustic.toFixed(1)} dB) breached the ${isCritical ? acCrit : acWarn} dB ${severity.toLowerCase()} threshold.`,
      rootCause: {
        triggerSensor: 'Acoustic Sound Sensor',
        thresholdCrossed: `${reading.acoustic.toFixed(1)} dB >= ${isCritical ? acCrit : acWarn} dB (${severity})`,
        supportingReadings: [
          `Vibration RMS: ${reading.vibration.toFixed(2)} mm/s`,
          `Operating Speed: ${reading.rpm} RPM`,
        ],
        observedAbnormality:
          'Elevated airborne sound energy above nominal acoustic envelope.',
        possibleMechanicalCauses: [
          'Fluid cavitation or air entrainment (slurry/centrifugal pump stages)',
          'Mechanical seal friction or stationary-to-rotating shroud rub',
          'Dry bearing cage chatter emitting ultrasonic harmonics',
        ],
        nextStep: rec.action,
      },
      recommendation: rec,
      detectedAt: reading.fullTimestamp,
      isRuleBasedDemo: true,
    });
  }

  // Sort most severe & highest confidence faults first
  return faults.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === 'Critical' ? -1 : 1;
    return b.confidence - a.confidence;
  });
}
