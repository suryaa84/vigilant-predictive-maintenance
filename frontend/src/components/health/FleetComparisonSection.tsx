import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ReferenceLine,
} from 'recharts';
import { BarChart3, AlertTriangle } from 'lucide-react';
import type { MachineDiagnosticSnapshot } from '../../types/diagnostics';
import { useTheme } from '../../context/useTheme';
import { StatusPill } from '../common/StatusPill';

interface FleetComparisonSectionProps {
  snapshots: MachineDiagnosticSnapshot[];
  selectedMachineId: string;
  onSelectMachineId: (id: string) => void;
}

interface ComparisonTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: {
      name: string;
      score: number;
      category: string;
      faultCount: number;
      vibration: number;
      isWorst: boolean;
    };
  }>;
  isDark: boolean;
}

const ComparisonTooltip: React.FC<ComparisonTooltipProps> = ({
  active,
  payload,
  isDark,
}) => {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0].payload;

  return (
    <div
      className={`rounded-xl border p-3 text-xs font-mono shadow-xl ${
        isDark
          ? 'bg-slate-900/95 border-slate-700 text-slate-200'
          : 'bg-white border-slate-200 text-slate-800'
      }`}
    >
      <div className="font-bold flex items-center gap-2 pb-1.5 mb-1.5 border-b border-slate-200/70 dark:border-slate-800">
        <span>{item.name}</span>
        {item.isWorst && (
          <span className="text-[9px] px-1.5 py-0.2 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400">
            LOWEST
          </span>
        )}
      </div>
      <div className="space-y-1">
        <div>Health Score: <strong>{item.score}/100</strong> ({item.category})</div>
        <div>Vibration RMS: <strong>{item.vibration.toFixed(2)} mm/s</strong></div>
        <div>Active Faults: <strong>{item.faultCount}</strong></div>
      </div>
    </div>
  );
};

export const FleetComparisonSection: React.FC<FleetComparisonSectionProps> = ({
  snapshots,
  selectedMachineId,
  onSelectMachineId,
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const chartData = snapshots.map((s) => ({
    id: s.machine.id,
    name: s.machine.name.replace('Demo ', ''),
    score: s.health.score,
    category: s.health.category,
    faultCount: s.faults.length,
    vibration: s.reading.vibration,
    isWorst: s.isWorstPerforming,
    color:
      s.health.category === 'Critical'
        ? '#f43f5e'
        : s.health.category === 'Warning'
        ? '#f59e0b'
        : '#10b981',
  }));

  return (
    <div className="rounded-xl bg-white dark:bg-[#0d121e] border border-slate-200/90 dark:border-slate-800/80 p-5 shadow-sm dark:shadow-none theme-transition space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3.5 border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-sky-50 dark:bg-sky-500/10 border border-sky-200 dark:border-sky-500/20 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 uppercase font-mono tracking-wider">
              Fleet Health Comparison
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Side-by-side comparison across Motor 01, Pump 02, and Compressor 03
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Health Score Comparison Chart */}
        <div className="xl:col-span-5 flex flex-col">
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 12, right: 16, left: -12, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.08)'}
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  stroke={isDark ? '#94a3b8' : '#475569'}
                  fontSize={11}
                  fontFamily="var(--font-mono)"
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  stroke={isDark ? '#94a3b8' : '#475569'}
                  fontSize={11}
                  fontFamily="var(--font-mono)"
                  tickLine={false}
                />
                <Tooltip content={<ComparisonTooltip isDark={isDark} />} />
                <ReferenceLine
                  y={80}
                  stroke={isDark ? '#34d399' : '#059669'}
                  strokeDasharray="4 4"
                />
                <ReferenceLine
                  y={50}
                  stroke={isDark ? '#fb7185' : '#e11d48'}
                  strokeDasharray="4 4"
                />
                <Bar dataKey="score" radius={[6, 6, 0, 0]} maxBarSize={54} isAnimationActive={false}>
                  {chartData.map((entry) => (
                    <Cell key={entry.id} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center justify-center gap-4 text-[10px] font-mono text-slate-500 dark:text-slate-400 pt-1">
            <span className="flex items-center gap-1.5">
              <span className="w-3 border-t-2 border-dashed border-emerald-600 dark:border-emerald-400" />
              Healthy (&ge; 80)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 border-t-2 border-dashed border-rose-600 dark:border-rose-400" />
              Critical (&lt; 50)
            </span>
          </div>
        </div>

        {/* Side-by-Side Telemetry & Status Table */}
        <div className="xl:col-span-7 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-50 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
              <tr>
                <th className="py-2.5 px-3 font-semibold uppercase text-[10px]">Asset</th>
                <th className="py-2.5 px-3 font-semibold uppercase text-[10px]">Score</th>
                <th className="py-2.5 px-3 font-semibold uppercase text-[10px]">Vib (mm/s)</th>
                <th className="py-2.5 px-3 font-semibold uppercase text-[10px]">Temp (°C)</th>
                <th className="py-2.5 px-3 font-semibold uppercase text-[10px]">RPM</th>
                <th className="py-2.5 px-3 font-semibold uppercase text-[10px]">Acoustic</th>
                <th className="py-2.5 px-3 font-semibold uppercase text-[10px]">Status</th>
                <th className="py-2.5 px-3 font-semibold uppercase text-[10px]">Faults</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
              {snapshots.map((s) => {
                const isSelected = s.machine.id === selectedMachineId;
                return (
                  <tr
                    key={s.machine.id}
                    onClick={() => onSelectMachineId(s.machine.id)}
                    className={`cursor-pointer transition-colors ${
                      s.isWorstPerforming
                        ? 'bg-amber-50/40 dark:bg-amber-950/15 hover:bg-amber-50/70 dark:hover:bg-amber-950/25'
                        : isSelected
                        ? 'bg-emerald-50/30 dark:bg-slate-800/60'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-900/40'
                    }`}
                  >
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <span>{s.machine.name.replace('Demo ', '')}</span>
                      </div>
                      {s.isWorstPerforming ? (
                        <div className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                          <AlertTriangle className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                          <span>Worst Asset (#{s.healthRank})</span>
                        </div>
                      ) : (
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">
                          Rank #{s.healthRank} of {snapshots.length}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-slate-100">
                      {s.health.score}/100
                    </td>
                    <td className="py-2.5 px-3">{s.reading.vibration.toFixed(2)}</td>
                    <td className="py-2.5 px-3">{s.reading.temperature.toFixed(1)}</td>
                    <td className="py-2.5 px-3">{s.reading.rpm}</td>
                    <td className="py-2.5 px-3">{s.reading.acoustic.toFixed(1)} dB</td>
                    <td className="py-2.5 px-3">
                      <StatusPill status={s.health.status} showDot={false} className="text-[10px] py-0 px-2" />
                    </td>
                    <td className="py-2.5 px-3 font-semibold">
                      {s.faults.length > 0 ? (
                        <span className="text-amber-700 dark:text-amber-400">
                          {s.faults.length} active
                        </span>
                      ) : (
                        <span className="text-slate-500 dark:text-slate-400">0</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
