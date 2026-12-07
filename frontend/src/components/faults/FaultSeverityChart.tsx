import React, { useState } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { PieChart as PieIcon, CheckCircle2 } from 'lucide-react';
import type { DetectedFault } from '../../types/diagnostics';
import { useTheme } from '../../context/useTheme';

interface FaultSeverityChartProps {
  faults: DetectedFault[];
}

export const FaultSeverityChart: React.FC<FaultSeverityChartProps> = ({ faults }) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [selectedSeverity, setSelectedSeverity] = useState<'Critical' | 'Warning' | null>(null);

  const criticalCount = faults.filter((f) => f.severity === 'Critical').length;
  const warningCount = faults.filter((f) => f.severity === 'Warning').length;

  const severityData = [
    { name: 'Critical', value: criticalCount, color: '#f43f5e' },
    { name: 'Warning', value: warningCount, color: '#f59e0b' },
  ].filter((d) => d.value > 0);

  // Aggregate by fault category for bar distribution
  const categoryMap = new Map<string, { name: string; count: number; maxConfidence: number }>();
  faults.forEach((f) => {
    const shortName = f.faultName
      .replace('Excessive Vibration / ', '')
      .replace(' Activity', '')
      .replace(' Degradation', '');
    const existing = categoryMap.get(shortName);
    if (existing) {
      existing.count += 1;
      existing.maxConfidence = Math.max(existing.maxConfidence, f.confidence);
    } else {
      categoryMap.set(shortName, {
        name: shortName,
        count: 1,
        maxConfidence: f.confidence,
      });
    }
  });

  const categoryData = Array.from(categoryMap.values());

  return (
    <div className="rounded-xl bg-white dark:bg-[#0d121e] border border-slate-200/90 dark:border-slate-800/80 p-5 shadow-sm dark:shadow-none theme-transition flex flex-col justify-between">
      <div className="flex items-start gap-3 pb-3.5 border-b border-slate-100 dark:border-slate-800/80">
        <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
          <PieIcon className="w-4.5 h-4.5" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 uppercase font-mono tracking-wider">
            Fault Severity & Category Distribution
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Active rule detections grouped by severity level and failure mode
          </p>
        </div>
      </div>

      {faults.length === 0 ? (
        <div className="py-10 text-center flex flex-col items-center justify-center text-slate-500 dark:text-slate-400">
          <div className="w-11 h-11 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mb-2">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <p className="text-xs font-mono font-semibold text-slate-800 dark:text-slate-200">
            Zero Active Faults in Scope
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Severity distribution is empty while all selected machines operate normally.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center my-4">
          {/* Unobstructed Donut + External Legend */}
          <div className="md:col-span-5 flex items-center gap-4">
            <div className="w-36 h-36 relative shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={severityData}
                    cx="50%"
                    cy="50%"
                    innerRadius={38}
                    outerRadius={56}
                    paddingAngle={severityData.length > 1 ? 4 : 0}
                    dataKey="value"
                    stroke={isDark ? '#0d121e' : '#ffffff'}
                    strokeWidth={2}
                    isAnimationActive={false}
                    onMouseEnter={(_, idx) =>
                      setSelectedSeverity(severityData[idx]?.name as 'Critical' | 'Warning')
                    }
                    onMouseLeave={() => setSelectedSeverity(null)}
                  >
                    {severityData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none font-mono">
                <span className="text-lg font-bold text-slate-900 dark:text-slate-100 leading-none">
                  {selectedSeverity === 'Critical'
                    ? criticalCount
                    : selectedSeverity === 'Warning'
                    ? warningCount
                    : faults.length}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                  {selectedSeverity || 'Total'}
                </span>
              </div>
            </div>

            <div className="space-y-2 text-xs font-mono flex-1">
              <div className="p-2 rounded-lg bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-500/30 flex items-center justify-between">
                <span className="text-rose-800 dark:text-rose-300 font-semibold">Critical</span>
                <span className="font-bold text-rose-900 dark:text-rose-200">{criticalCount}</span>
              </div>
              <div className="p-2 rounded-lg bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-500/30 flex items-center justify-between">
                <span className="text-amber-800 dark:text-amber-300 font-semibold">Warning</span>
                <span className="font-bold text-amber-900 dark:text-amber-200">{warningCount}</span>
              </div>
            </div>
          </div>

          {/* Category Bar Breakdown */}
          <div className="md:col-span-7 h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryData}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.08)'}
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  stroke={isDark ? '#94a3b8' : '#475569'}
                  fontSize={11}
                  fontFamily="var(--font-mono)"
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={110}
                  stroke={isDark ? '#94a3b8' : '#475569'}
                  fontSize={10}
                  fontFamily="var(--font-mono)"
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#0f172a' : '#ffffff',
                    borderColor: isDark ? '#334155' : '#e2e8f0',
                    color: isDark ? '#f8fafc' : '#0f172a',
                    borderRadius: '0.75rem',
                    fontSize: '11px',
                    fontFamily: 'var(--font-mono)',
                  }}
                  itemStyle={{ color: isDark ? '#38bdf8' : '#0284c7' }}
                  labelStyle={{ color: isDark ? '#e2e8f0' : '#0f172a', fontWeight: 700 }}
                />
                <Bar
                  dataKey="count"
                  name="Active Detections"
                  fill={isDark ? '#38bdf8' : '#0284c7'}
                  radius={[0, 6, 6, 0]}
                  barSize={18}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};
