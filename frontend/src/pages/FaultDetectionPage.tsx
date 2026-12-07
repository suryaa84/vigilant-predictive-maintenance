import React, { useState } from 'react';
import {
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Pause,
  Play,
  FlaskConical,
  Cpu,
  BookOpen,
  HeartPulse,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Machine } from '../types';
import { DEMO_MACHINES } from '../data/mockData';
import { type DiagnosticScenario } from '../hooks/useFleetDiagnostics';
import { useFleetDiagnosticsContext } from '../context/useFleetDiagnosticsContext';
import { SUPPORTED_FAULT_RULES } from '../services/faultDetectionEngine';
import { FaultDiagnosticCard } from '../components/faults/FaultDiagnosticCard';
import { FaultSeverityChart } from '../components/faults/FaultSeverityChart';
import { FaultHistoryPanel } from '../components/faults/FaultHistoryPanel';
import { DemoTag } from '../components/common/DemoTag';

interface FaultDetectionPageProps {
  machine: Machine;
  onSelectMachine: (machine: Machine) => void;
}

const SCENARIO_OPTIONS: { value: DiagnosticScenario; label: string }[] = [
  { value: 'default_fleet', label: 'Fleet Telemetry Baseline' },
  { value: 'all_nominal', label: 'All Machines Nominal (Empty State)' },
  { value: 'inject_bearing', label: 'Simulate Bearing Degradation' },
  { value: 'inject_overheating', label: 'Simulate Motor Overheating' },
  { value: 'inject_multi_critical', label: 'Simulate Multi-Fault Critical' },
];

export const FaultDetectionPage: React.FC<FaultDetectionPageProps> = ({
  machine,
  onSelectMachine,
}) => {
  const [machineFilter, setMachineFilter] = useState<'all' | string>('all');

  const {
    snapshots,
    allActiveFaults,
    worstMachine,
    faultHistory,
    isStreaming,
    scenario,
    setScenario,
    toggleStreaming,
    clearFaultHistory,
  } = useFleetDiagnosticsContext();

  const filteredSnapshots =
    machineFilter === 'all'
      ? snapshots
      : snapshots.filter((s) => s.machine.id === machineFilter);

  const visibleFaults = filteredSnapshots.flatMap((s) => s.faults);
  const criticalCount = visibleFaults.filter((f) => f.severity === 'Critical').length;
  const warningCount = visibleFaults.filter((f) => f.severity === 'Warning').length;
  const meanConfidence =
    visibleFaults.length > 0
      ? Math.round(
          visibleFaults.reduce((sum, f) => sum + f.confidence, 0) /
            visibleFaults.length
        )
      : 0;

  return (
    <div className="space-y-6">
      {/* 1. Rule-Based Diagnostic Demonstration Notice & Controls */}
      <div className="rounded-xl bg-white dark:bg-[#0d121e] border border-slate-200/90 dark:border-slate-800/80 p-5 shadow-sm dark:shadow-none theme-transition">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight font-mono">
                  Intelligent Fault Detection & Root Cause Analysis
                </h1>
                <DemoTag label="RULE-BASED DIAGNOSTIC DEMO" />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Deterministic multi-sensor correlation rules evaluating simulated telemetry (pre-ML baseline; no trained AI model is running)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap text-xs font-mono">
            <button
              onClick={toggleStreaming}
              className={`px-3 py-1.5 rounded-lg border font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                isStreaming
                  ? 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/10 dark:hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
                  : 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
              }`}
            >
              {isStreaming ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause Diagnostics</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Resume Diagnostics</span>
                </>
              )}
            </button>

            <Link
              to="/machine-health"
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-medium transition-colors flex items-center gap-1.5"
            >
              <HeartPulse className="w-3.5 h-3.5" />
              <span>Health Scores</span>
            </Link>
          </div>
        </div>

        {/* Filter & Scenario Bar */}
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs font-mono">
          {/* Machine Filter Buttons */}
          <div className="flex items-center gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto max-w-full self-start lg:self-auto">
            <button
              onClick={() => setMachineFilter('all')}
              className={`px-2.5 py-1 rounded-md transition-all font-medium whitespace-nowrap cursor-pointer ${
                machineFilter === 'all'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs font-bold border border-slate-200/80 dark:border-slate-700'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              All Fleet ({allActiveFaults.length})
            </button>
            {DEMO_MACHINES.map((m) => {
              const count = snapshots.find((s) => s.machine.id === m.id)?.faults.length ?? 0;
              const isSelected = machineFilter === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => {
                    setMachineFilter(m.id);
                    onSelectMachine(m);
                  }}
                  className={`px-2.5 py-1 rounded-md transition-all font-medium whitespace-nowrap cursor-pointer ${
                    isSelected
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs font-bold border border-slate-200/80 dark:border-slate-700'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {m.name.replace('Demo ', '')} ({count})
                </button>
              );
            })}
          </div>

          {/* Fault Simulation Scenario Selector */}
          <div className="flex items-center gap-2">
            <label
              htmlFor="fault-scenario-select"
              className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 shrink-0"
            >
              <FlaskConical className="w-3.5 h-3.5" />
              Rule Test ({machine.name.replace('Demo ', '')}):
            </label>
            <select
              id="fault-scenario-select"
              value={scenario}
              onChange={(e) => setScenario(e.target.value as DiagnosticScenario)}
              className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
            >
              {SCENARIO_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 2. Active Fault Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
        <div className="rounded-xl bg-white dark:bg-[#0d121e] border border-slate-200/90 dark:border-slate-800/80 p-4 shadow-sm dark:shadow-none theme-transition">
          <div className="text-[11px] uppercase text-slate-500 dark:text-slate-400">
            Active Faults (Scope)
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">
              {visibleFaults.length}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Across {filteredSnapshots.length} {filteredSnapshots.length === 1 ? 'asset' : 'assets'}
            </span>
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#0d121e] border border-slate-200/90 dark:border-slate-800/80 p-4 shadow-sm dark:shadow-none theme-transition">
          <div className="text-[11px] uppercase text-slate-500 dark:text-slate-400">
            Severity Breakdown
          </div>
          <div className="mt-2 flex items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-500/15 text-rose-800 dark:text-rose-300 font-bold">
              <AlertCircle className="w-3.5 h-3.5" />
              {criticalCount} Critical
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 font-bold">
              <AlertTriangle className="w-3.5 h-3.5" />
              {warningCount} Warning
            </span>
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#0d121e] border border-slate-200/90 dark:border-slate-800/80 p-4 shadow-sm dark:shadow-none theme-transition">
          <div className="text-[11px] uppercase text-slate-500 dark:text-slate-400">
            Mean Rule Confidence
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">
              {visibleFaults.length > 0 ? `${meanConfidence}%` : '--'}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Deterministic
            </span>
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#0d121e] border border-slate-200/90 dark:border-slate-800/80 p-4 shadow-sm dark:shadow-none theme-transition">
          <div className="text-[11px] uppercase text-slate-500 dark:text-slate-400">
            Priority Attention Asset
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            {worstMachine && worstMachine.faults.length > 0 ? (
              <>
                <Cpu className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                    {worstMachine.machine.name}
                  </div>
                  <div className="text-[10px] text-amber-700 dark:text-amber-400">
                    Health {worstMachine.health.score}/100 • {worstMachine.faults.length} faults
                  </div>
                </div>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  All Assets Nominal
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 3. Severity Chart & Recent Detection History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <FaultSeverityChart faults={visibleFaults} />
        </div>
        <div className="lg:col-span-5">
          <FaultHistoryPanel history={faultHistory} onClearHistory={clearFaultHistory} />
        </div>
      </div>

      {/* 4. Machine-Wise Detected Faults & Root Cause Diagnostics (or Empty State) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 uppercase font-mono tracking-wider">
            Detected Faults & Root Cause Diagnostics
          </h2>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Showing {visibleFaults.length} active {visibleFaults.length === 1 ? 'condition' : 'conditions'}
          </span>
        </div>

        {visibleFaults.length === 0 ? (
          <div className="rounded-xl bg-white dark:bg-[#0d121e] border border-slate-200/90 dark:border-slate-800/80 p-10 text-center flex flex-col items-center justify-center shadow-sm dark:shadow-none theme-transition">
            <div className="w-14 h-14 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mb-3">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 font-mono">
              No Faults Detected
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mt-1 leading-relaxed">
              {machineFilter === 'all'
                ? 'All rotating assets in the current scope are operating within configured warning and critical boundaries.'
                : `${filteredSnapshots[0]?.machine.name} is operating normally with zero active rule-based fault detections.`}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {visibleFaults.map((fault) => (
              <FaultDiagnosticCard key={fault.id} fault={fault} />
            ))}
          </div>
        )}
      </div>

      {/* 5. Supported Rule-Based Fault Catalog */}
      <div className="rounded-xl bg-white dark:bg-[#0d121e] border border-slate-200/90 dark:border-slate-800/80 p-5 shadow-sm dark:shadow-none theme-transition">
        <div className="flex items-center gap-2.5 pb-3.5 border-b border-slate-100 dark:border-slate-800/80">
          <BookOpen className="w-4.5 h-4.5 text-sky-600 dark:text-sky-400" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 uppercase font-mono tracking-wider">
              Active Diagnostic Rule Catalog (Pre-ML Baseline)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Five deterministic pattern rules evaluated continuously across incoming simulated telemetry
            </p>
          </div>
        </div>

        <div className="mt-3.5 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-50 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
              <tr>
                <th className="py-2.5 px-4 font-semibold uppercase text-[10px]">Fault Category</th>
                <th className="py-2.5 px-4 font-semibold uppercase text-[10px]">Sensor Trigger Rule</th>
                <th className="py-2.5 px-4 font-semibold uppercase text-[10px]">Primary Mechanical Focus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
              {SUPPORTED_FAULT_RULES.map((rule) => (
                <tr key={rule.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                  <td className="py-2.5 px-4 font-bold text-slate-900 dark:text-slate-100">{rule.name}</td>
                  <td className="py-2.5 px-4 text-emerald-700 dark:text-emerald-400">{rule.triggerSummary}</td>
                  <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400">{rule.mechanicalFocus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
