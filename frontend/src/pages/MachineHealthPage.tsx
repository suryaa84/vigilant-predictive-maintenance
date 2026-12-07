import React from 'react';
import {
  HeartPulse,
  Pause,
  Play,
  AlertTriangle,
  ShieldCheck,
  Activity,
  FlaskConical,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Machine } from '../types';
import { type DiagnosticScenario } from '../hooks/useFleetDiagnostics';
import { useFleetDiagnosticsContext } from '../context/useFleetDiagnosticsContext';
import { MachineHealthCard } from '../components/health/MachineHealthCard';
import { HealthScoreBreakdownPanel } from '../components/health/HealthScoreBreakdownPanel';
import { FleetComparisonSection } from '../components/health/FleetComparisonSection';
import { DemoTag } from '../components/common/DemoTag';

interface MachineHealthPageProps {
  machine: Machine;
  onSelectMachine: (machine: Machine) => void;
}

const SCENARIO_OPTIONS: { value: DiagnosticScenario; label: string }[] = [
  { value: 'default_fleet', label: 'Fleet Telemetry Baseline' },
  { value: 'all_nominal', label: 'All Machines Nominal' },
  { value: 'inject_bearing', label: 'Test Bearing Degradation' },
  { value: 'inject_overheating', label: 'Test Motor Overheating' },
  { value: 'inject_multi_critical', label: 'Test Multi-Fault Critical' },
];

export const MachineHealthPage: React.FC<MachineHealthPageProps> = ({
  machine,
  onSelectMachine,
}) => {
  const {
    snapshots,
    allActiveFaults,
    worstMachine,
    isStreaming,
    scenario,
    setScenario,
    toggleStreaming,
  } = useFleetDiagnosticsContext();

  const selectedSnapshot =
    snapshots.find((s) => s.machine.id === machine.id) || snapshots[0];

  const averageHealth = Math.round(
    snapshots.reduce((acc, s) => acc + s.health.score, 0) /
      Math.max(snapshots.length, 1)
  );

  return (
    <div className="space-y-6">
      {/* Top Rule-Based Health Banner & Controls */}
      <div className="rounded-xl bg-white dark:bg-[#0d121e] border border-slate-200/90 dark:border-slate-800/80 p-5 shadow-sm dark:shadow-none theme-transition">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 flex items-center justify-center text-emerald-700 dark:text-emerald-400 shrink-0">
              <HeartPulse className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight font-mono">
                  Machine Health Scoring Matrix
                </h1>
                <DemoTag label="RULE-BASED SCORING" />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Deterministic [0–100] health index derived from simulated telemetry readings and active ISO thresholds (not an ML model)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap text-xs font-mono">
            {/* Stream Pause/Resume */}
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
                  <span>Pause Evaluation</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Resume Evaluation</span>
                </>
              )}
            </button>

            <Link
              to="/live-monitoring"
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-medium transition-colors flex items-center gap-1.5"
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Live Stream</span>
            </Link>
          </div>
        </div>

        {/* Fleet Overview Strip & Diagnostic Scenario Switcher */}
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs font-mono">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Fleet Mean Score: <strong className="text-slate-900 dark:text-slate-100">{averageHealth}/100</strong>
            </span>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
              Active Rule Faults: <strong className="text-slate-900 dark:text-slate-100">{allActiveFaults.length}</strong>
            </span>

            {worstMachine && worstMachine.isWorstPerforming && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 text-amber-900 dark:text-amber-300 font-semibold">
                <AlertTriangle className="w-3.5 h-3.5" />
                Lowest Performing: {worstMachine.machine.name} ({worstMachine.health.score}/100)
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="health-scenario-select"
              className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 shrink-0"
            >
              <FlaskConical className="w-3.5 h-3.5" />
              Condition Test:
            </label>
            <select
              id="health-scenario-select"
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

      {/* Three Demonstration Machines Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {snapshots.map((snapshot) => (
          <MachineHealthCard
            key={snapshot.machine.id}
            snapshot={snapshot}
            isSelected={snapshot.machine.id === selectedSnapshot.machine.id}
            onSelect={() => onSelectMachine(snapshot.machine)}
            totalMachines={snapshots.length}
          />
        ))}
      </div>

      {/* Selected Machine Explainable Weighted Score Breakdown */}
      <HealthScoreBreakdownPanel snapshot={selectedSnapshot} />

      {/* Fleet Comparison Chart & Table */}
      <FleetComparisonSection
        snapshots={snapshots}
        selectedMachineId={selectedSnapshot.machine.id}
        onSelectMachineId={(id) => {
          const found = snapshots.find((s) => s.machine.id === id)?.machine;
          if (found) onSelectMachine(found);
        }}
      />
    </div>
  );
};
