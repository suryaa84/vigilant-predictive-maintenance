export type SensorType = 'vibration' | 'temperature' | 'rpm' | 'acoustic';

export type SensorHealthStatus = 'normal' | 'warning' | 'critical';

export interface LiveTelemetryPoint {
  id: string;
  time: string; // e.g. "16:04:12"
  fullTimestamp: string;
  vibration: number; // mm/s RMS
  vibrationPeak: number; // mm/s Peak
  temperature: number; // °C
  rpm: number; // RPM
  acoustic: number; // dB
  isAnomaly?: boolean;
}

export interface ThresholdConfig {
  sensor: SensorType;
  name: string;
  unit: string;
  warning: number;
  critical: number;
  min: number;
  max: number;
  step: number;
  standard: string;
  description: string;
}

export type SensorThresholds = Record<SensorType, ThresholdConfig>;

export interface LiveAlertItem {
  id: string;
  timestamp: string;
  sensor: SensorType;
  sensorName: string;
  level: 'warning' | 'critical';
  value: number;
  threshold: number;
  unit: string;
  message: string;
  acknowledged?: boolean;
}

export interface SensorStats {
  current: number;
  min: number;
  max: number;
  avg: number;
  delta: number;
  status: SensorHealthStatus;
}
