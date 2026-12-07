import React from 'react';
import {
  Activity,
  Thermometer,
  Gauge,
  Volume2,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  AlertCircle,
  Radio,
} from 'lucide-react';
import type { SensorType, SensorStats, ThresholdConfig } from '../../types/telemetry';

interface LiveSensorMetricCardProps {
  sensor: SensorType;
  stats: SensorStats;
  threshold: ThresholdConfig;
  isStreaming: boolean;
  onOpenThresholdModal?: (sensor: SensorType) => void;
}

export const LiveSensorMetricCard: React.FC<LiveSensorMetricCardProps> = ({
  sensor,
  stats,
  threshold,
  isStreaming,
  onOpenThresholdModal,
}) => {
  const { current, min, max, avg, delta, status } = stats;

  const getSensorMeta = () => {
    switch (sensor) {
      case 'vibration':
        return {
          title: 'Vibration RMS',
          subtitle: 'ISO 10816 Tri-Axial Velocity',
          icon: Activity,
          iconBg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
          decimals: 2,
        };
      case 'temperature':
        return {
          title: 'Surface Temp',
          subtitle: 'Thermocouple Drive End',
          icon: Thermometer,
          iconBg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
          decimals: 1,
        };
      case 'rpm':
        return {
          title: 'Motor Speed',
          subtitle: 'Optical Encoder Speed',
          icon: Gauge,
          iconBg: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
          decimals: 0,
        };
      case 'acoustic':
        return {
          title: 'Acoustic Sound',
          subtitle: 'High-Frequency Ultrasound',
          icon: Volume2,
          iconBg: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
          decimals: 1,
        };
    }
  };

  const meta = getSensorMeta();
  const Icon = meta.icon;

  // Status Styling & Alerts
  const isCritical = status === 'critical';
  const isWarning = status === 'warning';

  let cardBorder = 'border-slate-200/90 dark:border-slate-800/80';
  let cardBg = 'bg-white dark:bg-[#0d121e]';
  let statusBadge = (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
      <span className={`w-1.5 h-1.5 rounded-full bg-emerald-500 ${isStreaming ? 'animate-pulse' : ''}`} />
      Normal (Sim)
    </span>
  );

  if (isCritical) {
    cardBorder = 'border-rose-400/90 dark:border-rose-500/70 shadow-rose-500/10 shadow-lg';
    cardBg = 'bg-rose-50/50 dark:bg-rose-950/20';
    statusBadge = (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300 border border-rose-300 dark:border-rose-500/40 animate-pulse">
        <AlertCircle className="w-3 h-3 text-rose-600 dark:text-rose-400" />
        Critical Alert
      </span>
    );
  } else if (isWarning) {
    cardBorder = 'border-amber-400/90 dark:border-amber-500/70 shadow-amber-500/10 shadow-md';
    cardBg = 'bg-amber-50/50 dark:bg-amber-950/20';
    statusBadge = (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40">
        <AlertTriangle className="w-3 h-3 text-amber-600 dark:text-amber-400" />
        Warning State
      </span>
    );
  }

  // Calculate percentage of threshold range for progress gauge
  const rangeSpan = threshold.max - threshold.min;
  const progressPercent = Math.min(
    100,
    Math.max(0, ((current - threshold.min) / (rangeSpan || 1)) * 100)
  );
  const warnMarkerPercent = Math.min(
    100,
    Math.max(0, ((threshold.warning - threshold.min) / (rangeSpan || 1)) * 100)
  );
  const critMarkerPercent = Math.min(
    100,
    Math.max(0, ((threshold.critical - threshold.min) / (rangeSpan || 1)) * 100)
  );

  return (
    <div
      className={`rounded-xl border p-4.5 sm:p-5 flex flex-col justify-between transition-all duration-300 theme-transition ${cardBorder} ${cardBg}`}
    >
      {/* Top Header */}
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 shadow-xs ${meta.iconBg}`}
            >
              <Icon className="w-4.5 h-4.5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-mono tracking-tight">
                  {meta.title}
                </h3>
                <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
                  {threshold.unit}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-none mt-0.5">
                {meta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {statusBadge}
          </div>
        </div>

        {/* Current Value Display */}
        <div className="mt-4 flex items-baseline justify-between">
          <div className="flex items-baseline gap-1.5">
            <span
              className={`text-3xl sm:text-4xl font-extrabold font-mono tracking-tight transition-colors ${
                isCritical
                  ? 'text-rose-600 dark:text-rose-400'
                  : isWarning
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {current.toFixed(meta.decimals)}
            </span>
            <span className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
              {threshold.unit}
            </span>
          </div>

          {/* Delta vs Previous Reading */}
          <div className="flex items-center gap-1 text-xs font-mono">
            {delta > 0 ? (
              <span className="text-amber-600 dark:text-amber-400 flex items-center font-semibold">
                <TrendingUp className="w-3.5 h-3.5 mr-0.5" />
                +{delta.toFixed(meta.decimals)}
              </span>
            ) : delta < 0 ? (
              <span className="text-emerald-600 dark:text-emerald-400 flex items-center font-semibold">
                <TrendingDown className="w-3.5 h-3.5 mr-0.5" />
                {delta.toFixed(meta.decimals)}
              </span>
            ) : (
              <span className="text-slate-500 dark:text-slate-400 flex items-center">
                <Minus className="w-3.5 h-3.5 mr-0.5" />
                {(0).toFixed(meta.decimals)}
              </span>
            )}
          </div>
        </div>

        {/* Visual Threshold Gauge Bar */}
        <div className="mt-3.5">
          <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400 mb-1">
            <span>Range: {threshold.min} {threshold.unit}</span>
            <button
              onClick={() => onOpenThresholdModal?.(sensor)}
              className="hover:text-emerald-600 dark:hover:text-emerald-400 hover:underline cursor-pointer transition-colors"
              title="Configure threshold rules"
            >
              Limits: {threshold.warning} / {threshold.critical}
            </button>
          </div>

          <div className="relative w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800/80 overflow-hidden">
            {/* Warning limit tick line */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-amber-500/80 z-10"
              style={{ left: `${warnMarkerPercent}%` }}
              title={`Warning Threshold: ${threshold.warning}`}
            />
            {/* Critical limit tick line */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-rose-500/80 z-10"
              style={{ left: `${critMarkerPercent}%` }}
              title={`Critical Threshold: ${threshold.critical}`}
            />
            {/* Dynamic Value Progress Fill */}
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isCritical
                  ? 'bg-rose-500'
                  : isWarning
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Footer Stats & Node Indicator */}
      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80">
        <div className="grid grid-cols-3 gap-2 text-center font-mono">
          <div className="bg-slate-50 dark:bg-slate-900/60 p-1.5 rounded-md border border-slate-100 dark:border-slate-800/60">
            <span className="text-[9px] uppercase text-slate-500 dark:text-slate-400 block leading-tight">Min</span>
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {min.toFixed(meta.decimals)}
            </span>
          </div>
          <div className="bg-slate-50 dark:bg-slate-900/60 p-1.5 rounded-md border border-slate-100 dark:border-slate-800/60">
            <span className="text-[9px] uppercase text-slate-500 dark:text-slate-400 block leading-tight">Avg</span>
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {avg.toFixed(meta.decimals)}
            </span>
          </div>
          <div className="bg-slate-50 dark:bg-slate-900/60 p-1.5 rounded-md border border-slate-100 dark:border-slate-800/60">
            <span className="text-[9px] uppercase text-slate-500 dark:text-slate-400 block leading-tight">Max</span>
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {max.toFixed(meta.decimals)}
            </span>
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1 truncate">
            <Radio className="w-3 h-3 text-slate-400" />
            ESP32 Ch-{sensor === 'vibration' ? '1 (SPI)' : sensor === 'temperature' ? '2 (I2C)' : sensor === 'rpm' ? '3 (Pulse)' : '4 (ADC)'}
          </span>
          <span className="text-[10px] text-amber-600/90 dark:text-amber-400/90 font-medium">
            MOCK DATA
          </span>
        </div>
      </div>
    </div>
  );
};
