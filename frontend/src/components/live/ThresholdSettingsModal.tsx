import React, { useState, useEffect } from 'react';
import {
  Sliders,
  X,
  RotateCcw,
  ShieldCheck,
  Activity,
  Thermometer,
  Gauge,
  Volume2,
  AlertTriangle,
  AlertCircle,
} from 'lucide-react';
import type { SensorThresholds, SensorType } from '../../types/telemetry';
import { validateThresholdValue } from '../../services/telemetrySimulator';

interface ThresholdSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  thresholds: SensorThresholds;
  onUpdateThreshold: (sensor: SensorType, key: 'warning' | 'critical', value: number) => void;
  onResetDefaults: () => void;
  focusSensor?: SensorType | null;
}

type FieldKey = `${SensorType}.${'warning' | 'critical'}`;

const SENSOR_KEYS: SensorType[] = ['vibration', 'temperature', 'rpm', 'acoustic'];

const getSensorIcon = (sensor: SensorType) => {
  switch (sensor) {
    case 'vibration':
      return Activity;
    case 'temperature':
      return Thermometer;
    case 'rpm':
      return Gauge;
    case 'acoustic':
      return Volume2;
  }
};

const ThresholdSettingsModalContent: React.FC<Omit<ThresholdSettingsModalProps, 'isOpen'>> = ({
  onClose,
  thresholds,
  onUpdateThreshold,
  onResetDefaults,
  focusSensor,
}) => {
  const [drafts, setDrafts] = useState<Partial<Record<FieldKey, string>>>({});
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});

  // Close dialog on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleNumberChange = (
    sensorKey: SensorType,
    field: 'warning' | 'critical',
    rawText: string
  ) => {
    const fieldId: FieldKey = `${sensorKey}.${field}`;
    setDrafts((prev) => ({ ...prev, [fieldId]: rawText }));

    if (rawText.trim() === '') {
      setErrors((prev) => ({ ...prev, [fieldId]: 'Value is required.' }));
      return;
    }

    const parsed = Number(rawText);
    const result = validateThresholdValue(thresholds[sensorKey], field, parsed);

    if (!result.valid) {
      setErrors((prev) => ({ ...prev, [fieldId]: result.error || 'Invalid value.' }));
      return;
    }

    setErrors((prev) => {
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });
    onUpdateThreshold(sensorKey, field, result.value);
  };

  const handleNumberBlur = (sensorKey: SensorType, field: 'warning' | 'critical') => {
    const fieldId: FieldKey = `${sensorKey}.${field}`;
    // Revert invalid/transient draft text back to the valid committed threshold
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });
    setErrors((prev) => {
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });
  };

  const handleSliderChange = (
    sensorKey: SensorType,
    field: 'warning' | 'critical',
    val: number
  ) => {
    const fieldId: FieldKey = `${sensorKey}.${field}`;
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });
    setErrors((prev) => {
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });
    onUpdateThreshold(sensorKey, field, val);
  };

  const handleReset = () => {
    setDrafts({});
    setErrors({});
    onResetDefaults();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/80 backdrop-blur-xs animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="threshold-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl bg-white dark:bg-[#0d121e] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] theme-transition">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center">
              <Sliders className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2
                id="threshold-modal-title"
                className="text-base font-bold text-slate-900 dark:text-slate-100 font-mono tracking-tight"
              >
                Sensor Threshold Configuration
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Adjust alarm boundaries for simulated real-time threshold monitoring
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleReset}
              type="button"
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-mono font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Reset all thresholds to default standards"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset Defaults</span>
            </button>
            <button
              onClick={onClose}
              type="button"
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Close dialog"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Form Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {SENSOR_KEYS.map((sensorKey) => {
            const config = thresholds[sensorKey];
            const Icon = getSensorIcon(sensorKey);
            const isFocused = focusSensor === sensorKey;

            const warnField: FieldKey = `${sensorKey}.warning`;
            const critField: FieldKey = `${sensorKey}.critical`;
            const warnValueText = drafts[warnField] ?? String(config.warning);
            const critValueText = drafts[critField] ?? String(config.critical);
            const warnError = errors[warnField];
            const critError = errors[critField];

            return (
              <div
                key={sensorKey}
                className={`p-4 rounded-xl border transition-all ${
                  isFocused
                    ? 'border-emerald-500/60 bg-emerald-50/20 dark:bg-emerald-500/5 shadow-xs'
                    : 'border-slate-200/90 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/40'
                }`}
              >
                {/* Channel Header */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80 gap-2 flex-wrap">
                  <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 font-mono">
                        {config.name}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                        Unit: {config.unit} • {config.standard}
                      </p>
                    </div>
                  </div>

                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    Range: {config.min} - {config.max} {config.unit}
                  </span>
                </div>

                {/* Dual Slider + Numeric Controls (Warning & Critical) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3.5">
                  {/* Warning Threshold Control */}
                  <div className="space-y-2 bg-white dark:bg-slate-900/80 p-3 rounded-lg border border-slate-200/80 dark:border-slate-800/80">
                    <div className="flex items-center justify-between gap-2 text-xs font-mono">
                      <label
                        htmlFor={`input-${sensorKey}-warning`}
                        className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400 font-medium"
                      >
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        Warning Limit
                      </label>
                      <div className="flex items-center gap-1">
                        <input
                          id={`input-${sensorKey}-warning`}
                          name={`${sensorKey}-warning`}
                          type="number"
                          min={config.min}
                          max={config.max}
                          step={config.step}
                          value={warnValueText}
                          onChange={(e) =>
                            handleNumberChange(sensorKey, 'warning', e.target.value)
                          }
                          onBlur={() => handleNumberBlur(sensorKey, 'warning')}
                          aria-invalid={Boolean(warnError)}
                          className={`w-20 px-2 py-0.5 text-right font-bold rounded border text-xs font-mono bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 ${
                            warnError
                              ? 'border-rose-500 focus:ring-rose-500'
                              : 'border-slate-300 dark:border-slate-700 focus:ring-amber-500'
                          }`}
                        />
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {config.unit}
                        </span>
                      </div>
                    </div>

                    <input
                      id={`slider-${sensorKey}-warning`}
                      name={`${sensorKey}-warning-slider`}
                      type="range"
                      min={config.min}
                      max={config.critical - config.step}
                      step={config.step}
                      value={config.warning}
                      onChange={(e) =>
                        handleSliderChange(sensorKey, 'warning', parseFloat(e.target.value))
                      }
                      aria-label={`${config.name} warning threshold slider`}
                      className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-amber-500"
                    />
                    <div className="flex justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      <span>Min: {config.min}</span>
                      <span>Must be &lt; {config.critical} {config.unit}</span>
                    </div>

                    {warnError && (
                      <p className="text-[10px] font-mono text-rose-600 dark:text-rose-400 leading-snug">
                        {warnError}
                      </p>
                    )}
                  </div>

                  {/* Critical Threshold Control */}
                  <div className="space-y-2 bg-white dark:bg-slate-900/80 p-3 rounded-lg border border-slate-200/80 dark:border-slate-800/80">
                    <div className="flex items-center justify-between gap-2 text-xs font-mono">
                      <label
                        htmlFor={`input-${sensorKey}-critical`}
                        className="flex items-center gap-1.5 text-rose-700 dark:text-rose-400 font-medium"
                      >
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        Critical Limit
                      </label>
                      <div className="flex items-center gap-1">
                        <input
                          id={`input-${sensorKey}-critical`}
                          name={`${sensorKey}-critical`}
                          type="number"
                          min={config.min}
                          max={config.max}
                          step={config.step}
                          value={critValueText}
                          onChange={(e) =>
                            handleNumberChange(sensorKey, 'critical', e.target.value)
                          }
                          onBlur={() => handleNumberBlur(sensorKey, 'critical')}
                          aria-invalid={Boolean(critError)}
                          className={`w-20 px-2 py-0.5 text-right font-bold rounded border text-xs font-mono bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 ${
                            critError
                              ? 'border-rose-500 focus:ring-rose-500'
                              : 'border-slate-300 dark:border-slate-700 focus:ring-rose-500'
                          }`}
                        />
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {config.unit}
                        </span>
                      </div>
                    </div>

                    <input
                      id={`slider-${sensorKey}-critical`}
                      name={`${sensorKey}-critical-slider`}
                      type="range"
                      min={config.warning + config.step}
                      max={config.max}
                      step={config.step}
                      value={config.critical}
                      onChange={(e) =>
                        handleSliderChange(sensorKey, 'critical', parseFloat(e.target.value))
                      }
                      aria-label={`${config.name} critical threshold slider`}
                      className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-rose-500"
                    />
                    <div className="flex justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      <span>Must be &gt; {config.warning} {config.unit}</span>
                      <span>Max: {config.max}</span>
                    </div>

                    {critError && (
                      <p className="text-[10px] font-mono text-rose-600 dark:text-rose-400 leading-snug">
                        {critError}
                      </p>
                    )}
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2.5 leading-relaxed">
                  {config.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/80 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 text-xs font-mono text-slate-500 dark:text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Valid thresholds are persisted automatically in browser storage</span>
          </div>

          <button
            onClick={onClose}
            type="button"
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-semibold transition-colors shadow-xs cursor-pointer"
          >
            Done & Save Settings
          </button>
        </div>
      </div>
    </div>
  );
};

export const ThresholdSettingsModal: React.FC<ThresholdSettingsModalProps> = ({
  isOpen,
  ...rest
}) => {
  if (!isOpen) return null;
  return <ThresholdSettingsModalContent {...rest} />;
};
