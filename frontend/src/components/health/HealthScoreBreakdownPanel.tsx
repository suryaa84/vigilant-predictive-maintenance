import React from 'react';
import { Sliders, Info, CheckCircle2, AlertTriangle, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { MachineDiagnosticSnapshot } from '../../types/diagnostics';
import { DemoTag } from '../common/DemoTag';

interface HealthScoreBreakdownPanelProps {
  snapshot: MachineDiagnosticSnapshot;
}

export const HealthScoreBreakdownPanel: React.FC<HealthScoreBreakdownPanelProps> = ({
  snapshot,
}) => {
  const { machine, health } = snapshot;

  return (
    <div className="rounded-xl bg-white dark:bg-[#0d121e] border border-slate-200/90 dark:border-slate-800/80 p-5 shadow-sm dark:shadow-none theme-transition">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 flex items-center justify-center text-emerald-700 dark:text-emerald-400 shrink-0">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 uppercase font-mono tracking-wider">
                Explainable Health Score Breakdown — {machine.name}
              </h2>
              <DemoTag label="RULE-BASED ENGINE" />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Weighted sensor contribution matrix ({health.methodologyVersion}) • Dominant driver:{' '}
              <span className="font-mono text-slate-700 dark:text-slate-300 font-semibold">
                {health.dominantFactor}
              </span>
            </p>
          </div>
        </div>

        <Link
          to="/fault-detection"
          className="text-xs font-mono font-semibold px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors self-start sm:self-auto"
        >
          View Fault Diagnostics →
        </Link>
      </div>

      {/* Weighted Sensor Contributions */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {health.contributions.map((c) => {
          const formattedVal =
            c.sensor === 'vibration'
              ? c.value.toFixed(2)
              : c.sensor === 'rpm'
              ? Math.round(c.value).toString()
              : c.value.toFixed(1);

          const statusIcon =
            c.status === 'critical' ? (
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            ) : c.status === 'warning' ? (
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            );

          const barColor =
            c.status === 'critical'
              ? 'bg-rose-500'
              : c.status === 'warning'
              ? 'bg-amber-500'
              : 'bg-emerald-500';

          return (
            <div
              key={c.sensor}
              className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800/80 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2 font-mono">
                <div className="flex items-center gap-2">
                  {statusIcon}
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    {c.label}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                    Weight {Math.round(c.weight * 100)}%
                  </span>
                </div>

                <div className="text-right text-xs">
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {formattedVal} {c.unit}
                  </span>
                </div>
              </div>

              {/* Channel Sub-Score Progress Bar */}
              <div>
                <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                  <span className="text-slate-500 dark:text-slate-400">
                    Channel Health: <strong className="text-slate-800 dark:text-slate-200">{c.sensorHealth}/100</strong>{' '}
                    <span className="text-[10px]">
                      (+{(c.sensorHealth * c.weight).toFixed(1)} pts)
                    </span>
                  </span>
                  <span
                    className={`font-semibold ${
                      c.penalty > 0.5
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    -{c.penalty.toFixed(1)} weighted pts
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                    style={{ width: `${c.sensorHealth}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400">
                <span>Limits: Warn {c.warningThreshold} / Crit {c.criticalThreshold} {c.unit}</span>
              </div>

              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                {c.rationale}
              </p>
            </div>
          );
        })}
      </div>

      {/* Score Reconciliation Summary */}
      <div className="mt-4 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 font-mono text-xs space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap text-slate-700 dark:text-slate-300">
            <span>
              Weighted Sensor Subtotal:{' '}
              <strong className="text-slate-900 dark:text-slate-100">{health.weightedScore}/100</strong>
            </span>
            <span className="text-slate-400">•</span>
            <span>
              Safety Guardrail Cap:{' '}
              <strong
                className={
                  health.guardrailDeduction > 0
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }
              >
                {health.guardrailDeduction > 0
                  ? `-${health.guardrailDeduction} pts (Cap <= ${health.guardrailCap})`
                  : '0 pts (No cap active)'}
              </strong>
            </span>
          </div>

          <div className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-bold">
            Final Reconciled Score: {health.score}/100 ({health.category})
          </div>
        </div>

        {health.guardrailReason && (
          <p className="text-[11px] text-amber-800 dark:text-amber-300 font-sans leading-snug">
            {health.guardrailReason}
          </p>
        )}
      </div>

      {/* Methodology Documentation Box */}
      <div className="mt-4 p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
        <Info className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-mono font-semibold text-slate-800 dark:text-slate-200 text-[11px]">
            Scoring Methodology & ML Transition Notes
          </div>
          <p className="text-[11px] leading-relaxed">
            Each sensor computes a deterministic [0–100] sub-score against its active Warning and Critical thresholds (shared with Live Monitoring), aggregated using ISO 10816-aligned weights (Vibration 40%, Temperature 25%, Acoustic 20%, Speed 15%). Safety guardrails cap total health at &le;78 for any Warning breach and &le;48 for any Critical breach. In later milestones, this module swaps cleanly for a trained regression/anomaly ML scorer without changing UI contracts.
          </p>
        </div>
      </div>
    </div>
  );
};
