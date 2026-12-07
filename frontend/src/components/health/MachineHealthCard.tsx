import React from 'react';
import {
  Activity,
  Thermometer,
  Gauge,
  Volume2,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Clock,
  Award,
} from 'lucide-react';
import type { MachineDiagnosticSnapshot } from '../../types/diagnostics';
import { StatusPill } from '../common/StatusPill';

interface MachineHealthCardProps {
  snapshot: MachineDiagnosticSnapshot;
  isSelected: boolean;
  onSelect: () => void;
  totalMachines: number;
}

export const MachineHealthCard: React.FC<MachineHealthCardProps> = ({
  snapshot,
  isSelected,
  onSelect,
  totalMachines,
}) => {
  const { machine, reading, health, faults, healthRank, isWorstPerforming } = snapshot;

  const isCritical = health.category === 'Critical';
  const isWarning = health.category === 'Warning';

  const strokeColor = isCritical
    ? '#f43f5e'
    : isWarning
    ? '#f59e0b'
    : '#10b981';

  const categoryBadge = isCritical ? (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300 border border-rose-300 dark:border-rose-500/40">
      <AlertCircle className="w-3 h-3" />
      Critical
    </span>
  ) : isWarning ? (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40">
      <AlertTriangle className="w-3 h-3" />
      Warning
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/30">
      <CheckCircle2 className="w-3 h-3" />
      Healthy
    </span>
  );

  // SVG circular gauge geometry
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (health.score / 100) * circumference;

  const vibContribution = health.contributions.find((c) => c.sensor === 'vibration');
  const tempContribution = health.contributions.find((c) => c.sensor === 'temperature');
  const rpmContribution = health.contributions.find((c) => c.sensor === 'rpm');
  const acousticContribution = health.contributions.find((c) => c.sensor === 'acoustic');

  const sensorTiles = [
    {
      label: 'Vibration',
      value: `${reading.vibration.toFixed(2)} mm/s`,
      icon: Activity,
      status: vibContribution?.status || 'normal',
    },
    {
      label: 'Temperature',
      value: `${reading.temperature.toFixed(1)} °C`,
      icon: Thermometer,
      status: tempContribution?.status || 'normal',
    },
    {
      label: 'Speed',
      value: `${reading.rpm} RPM`,
      icon: Gauge,
      status: rpmContribution?.status || 'normal',
    },
    {
      label: 'Acoustic',
      value: `${reading.acoustic.toFixed(1)} dB`,
      icon: Volume2,
      status: acousticContribution?.status || 'normal',
    },
  ];

  return (
    <div
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      role="button"
      tabIndex={0}
      aria-pressed={isSelected}
      className={`rounded-xl border p-5 flex flex-col justify-between transition-all cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 theme-transition ${
        isSelected
          ? 'ring-2 ring-emerald-500/60 border-emerald-500/70 bg-white dark:bg-[#0d121e] shadow-md'
          : isCritical
          ? 'border-rose-400/80 dark:border-rose-500/60 bg-rose-50/30 dark:bg-[#0d121e] hover:border-rose-500'
          : isWarning
          ? 'border-amber-400/80 dark:border-amber-500/60 bg-amber-50/30 dark:bg-[#0d121e] hover:border-amber-500'
          : 'border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#0d121e] hover:border-slate-300 dark:hover:border-slate-700'
      }`}
    >
      <div>
        {/* Card Header & Rank Marker */}
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800/80">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 font-mono truncate">
                {machine.name}
              </h3>
              <StatusPill status={health.status} className="text-[10px] py-0 px-2" />
            </div>
            <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {machine.tag} • {machine.ratedPowerKw} kW
            </p>
          </div>

          {/* Non-color-only Rank / Priority Indicator */}
          <div className="shrink-0 text-right">
            {isWorstPerforming ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-[10px] font-mono font-bold uppercase tracking-wide">
                <AlertTriangle className="w-3 h-3" />
                Lowest (#{healthRank}/{totalMachines})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[10px] font-mono font-semibold">
                <Award className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                Rank #{healthRank}/{totalMachines}
              </span>
            )}
          </div>
        </div>

        {/* Center Visual Health Gauge + Summary */}
        <div className="my-4 flex items-center gap-4">
          <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
            <svg className="w-24 h-24 -rotate-90" viewBox="0 0 92 92" aria-hidden="true">
              <circle
                cx="46"
                cy="46"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                className="text-slate-100 dark:text-slate-800"
              />
              <circle
                cx="46"
                cy="46"
                r={radius}
                fill="none"
                stroke={strokeColor}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-300"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-extrabold font-mono text-slate-900 dark:text-slate-100 leading-none">
                {health.score}
              </span>
              <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                / 100
              </span>
            </div>
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              {categoryBadge}
              <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                {faults.length === 0
                  ? '0 active faults'
                  : `${faults.length} rule ${faults.length === 1 ? 'fault' : 'faults'}`}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug line-clamp-3">
              {health.summaryExplanation}
            </p>
          </div>
        </div>

        {/* 4 Sensor Readings Grid */}
        <div className="grid grid-cols-2 gap-2">
          {sensorTiles.map((tile) => {
            const Icon = tile.icon;
            const tileAlert =
              tile.status === 'critical'
                ? 'border-rose-300 dark:border-rose-500/40 bg-rose-50/60 dark:bg-rose-950/20 text-rose-800 dark:text-rose-300'
                : tile.status === 'warning'
                ? 'border-amber-300 dark:border-amber-500/40 bg-amber-50/60 dark:bg-amber-950/20 text-amber-800 dark:text-amber-300'
                : 'border-slate-200/80 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/50 text-slate-800 dark:text-slate-200';

            return (
              <div
                key={tile.label}
                className={`px-2.5 py-2 rounded-lg border font-mono ${tileAlert}`}
              >
                <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1">
                    <Icon className="w-3 h-3" />
                    {tile.label}
                  </span>
                  {tile.status !== 'normal' && (
                    <span className="uppercase font-bold text-[9px]">
                      {tile.status}
                    </span>
                  )}
                </div>
                <div className="text-xs font-bold mt-0.5">{tile.value}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer Timestamp & Inspect Hint */}
      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-1">
          <Clock className="w-3 h-3" />
          Updated: {reading.fullTimestamp}
        </span>
        <span className={isSelected ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : ''}>
          {isSelected ? 'Inspecting Breakdown' : 'Click for breakdown'}
        </span>
      </div>
    </div>
  );
};
