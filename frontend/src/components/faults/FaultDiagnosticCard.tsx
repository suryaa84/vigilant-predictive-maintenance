import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Wrench,
  Clock,
  Cpu,
  SearchCheck,
  ArrowRight,
  Gauge,
} from 'lucide-react';
import type { DetectedFault } from '../../types/diagnostics';
import { DemoTag } from '../common/DemoTag';

interface FaultDiagnosticCardProps {
  fault: DetectedFault;
}

export const FaultDiagnosticCard: React.FC<FaultDiagnosticCardProps> = ({ fault }) => {
  const isCritical = fault.severity === 'Critical';

  const cardBorder = isCritical
    ? 'border-rose-300 dark:border-rose-500/50 bg-rose-50/20 dark:bg-[#0d121e]'
    : 'border-amber-300 dark:border-amber-500/40 bg-amber-50/20 dark:bg-[#0d121e]';

  const severityBadge = isCritical ? (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono font-bold uppercase bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300 border border-rose-300 dark:border-rose-500/40">
      <AlertCircle className="w-3.5 h-3.5" />
      Critical
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono font-bold uppercase bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40">
      <AlertTriangle className="w-3.5 h-3.5" />
      Warning
    </span>
  );

  const urgencyBadgeClass =
    fault.recommendation.urgency.startsWith('Immediate')
      ? 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300 border-rose-300 dark:border-rose-500/40'
      : fault.recommendation.urgency.startsWith('High')
      ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300 border-amber-300 dark:border-amber-500/40'
      : 'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300 border-sky-300 dark:border-sky-500/30';

  return (
    <div className={`rounded-xl border p-5 shadow-sm dark:shadow-none theme-transition space-y-4 ${cardBorder}`}>
      {/* Header: Fault Name, Machine, Severity & Confidence */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 pb-3.5 border-b border-slate-200/70 dark:border-slate-800/80">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            {severityBadge}
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 font-mono">
              {fault.faultName}
            </h3>
            <DemoTag label="RULE-BASED" />
          </div>

          <div className="flex items-center gap-3 text-xs font-mono text-slate-600 dark:text-slate-400 flex-wrap">
            <span className="flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-200">
              <Cpu className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              {fault.machineName}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              Detected: {fault.detectedAt}
            </span>
          </div>
        </div>

        {/* Rule Confidence Indicator */}
        <div className="w-full md:w-48 shrink-0 p-2.5 rounded-lg bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 font-mono">
          <div className="flex items-center justify-between text-[11px] mb-1">
            <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Gauge className="w-3 h-3" />
              Rule Confidence
            </span>
            <span className="font-bold text-slate-900 dark:text-slate-100">
              {fault.confidence}%
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full ${isCritical ? 'bg-rose-500' : 'bg-amber-500'}`}
              style={{ width: `${fault.confidence}%` }}
            />
          </div>
        </div>
      </div>

      {/* Detection Explanation + Contributing Sensor Chips */}
      <div className="space-y-2.5">
        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          {fault.explanation}
        </p>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            Contributing Readings:
          </span>
          {fault.contributingSensors.map((chip) => (
            <span
              key={chip.sensor}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-mono ${
                chip.status === 'critical'
                  ? 'bg-rose-100/80 dark:bg-rose-500/15 border-rose-300 dark:border-rose-500/40 text-rose-900 dark:text-rose-200'
                  : chip.status === 'warning'
                  ? 'bg-amber-100/80 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/40 text-amber-900 dark:text-amber-200'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              <span className="font-semibold">{chip.label}:</span>
              <span>{chip.reading}</span>
              <span className="text-[10px] opacity-75">(Limit: {chip.threshold})</span>
            </span>
          ))}
        </div>
      </div>

      {/* Root Cause Analysis: Observed Sensor Abnormalities vs Possible Mechanical Causes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200/90 dark:border-slate-800/80 space-y-2">
          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <SearchCheck className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            Observed Sensor Abnormalities
          </div>
          <div className="text-[11px] font-mono space-y-1 text-slate-600 dark:text-slate-300">
            <div>
              <span className="text-slate-500 dark:text-slate-400">Trigger: </span>
              <strong className="text-slate-900 dark:text-slate-100">{fault.rootCause.triggerSensor}</strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">Threshold Crossed: </span>
              <span className="text-amber-700 dark:text-amber-300 font-semibold">
                {fault.rootCause.thresholdCrossed}
              </span>
            </div>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
            {fault.rootCause.observedAbnormality}
          </p>
          <ul className="space-y-0.5 text-[11px] font-mono text-slate-500 dark:text-slate-400 pt-1">
            {fault.rootCause.supportingReadings.map((sr, i) => (
              <li key={i}>• {sr}</li>
            ))}
          </ul>
        </div>

        <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200/90 dark:border-slate-800/80 space-y-2">
          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
            Possible Underlying Mechanical Causes
          </div>
          <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
            {fault.rootCause.possibleMechanicalCauses.map((cause, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <ArrowRight className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <span>{cause}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Maintenance Recommendation Strip */}
      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
            <Wrench className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100 font-mono">
                Recommended Action: {fault.recommendation.action}
              </span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
              Target: <strong className="text-slate-700 dark:text-slate-300">{fault.recommendation.targetComponent}</strong> — {fault.recommendation.details}
            </p>
          </div>
        </div>

        <span className={`px-2.5 py-1 rounded-md border text-[11px] font-mono font-semibold shrink-0 self-start sm:self-center ${urgencyBadgeClass}`}>
          {fault.recommendation.urgency}
        </span>
      </div>
    </div>
  );
};
