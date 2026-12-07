import React, { useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import {
  Activity,
  Thermometer,
  Gauge,
  Volume2,
  Clock,
  Layers,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import type { LiveTelemetryPoint, SensorType, SensorThresholds } from '../../types/telemetry';
import { useTheme } from '../../context/useTheme';
import { DemoTag } from '../common/DemoTag';

interface LiveSensorChartProps {
  data: LiveTelemetryPoint[];
  thresholds: SensorThresholds;
  isStreaming: boolean;
  sampleIntervalMs: number;
  onToggleStreaming: () => void;
  onClearBuffer: () => void;
}

type ChartChannelView = 'all' | 'vibration' | 'temperature' | 'rpm' | 'acoustic';

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name: string;
    value: number;
    color: string;
    payload: LiveTelemetryPoint;
  }>;
  label?: string;
  isDark?: boolean;
}

const LiveTooltip: React.FC<CustomTooltipProps> = ({
  active,
  payload,
  label,
  isDark,
}) => {
  if (active && payload && payload.length) {
    const point = payload[0]?.payload;

    return (
      <div
        className={`border rounded-xl p-3.5 backdrop-blur-md text-xs font-mono min-w-[220px] shadow-xl ${
          isDark
            ? 'bg-slate-900/95 border-slate-700/80 text-slate-200'
            : 'bg-white/98 border-slate-200 text-slate-800'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 pb-2 mb-2">
          <span className="font-semibold flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            {point?.fullTimestamp || label}
          </span>
          <DemoTag label="MOCK STREAM" />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Vibration RMS:
            </span>
            <span className="font-bold">{point?.vibration?.toFixed(2)} mm/s</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              Surface Temp:
            </span>
            <span className="font-bold">{point?.temperature?.toFixed(1)} °C</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-sky-600 dark:text-sky-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-sky-500" />
              Motor Speed:
            </span>
            <span className="font-bold">{point?.rpm} RPM</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-purple-600 dark:text-purple-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-purple-500" />
              Acoustic Sound:
            </span>
            <span className="font-bold">{point?.acoustic?.toFixed(1)} dB</span>
          </div>
        </div>

        {point?.isAnomaly && (
          <div className="mt-2 pt-2 border-t border-rose-500/20 text-rose-500 text-[10px] font-semibold flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
            SIMULATED ANOMALY INJECTED
          </div>
        )}
      </div>
    );
  }
  return null;
};

export const LiveSensorChart: React.FC<LiveSensorChartProps> = ({
  data,
  thresholds,
  isStreaming,
  sampleIntervalMs,
  onToggleStreaming,
  onClearBuffer,
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [activeChannel, setActiveChannel] = useState<ChartChannelView>('all');
  const [windowSize, setWindowSize] = useState<'15' | '25' | 'all'>('25');

  // Filter data according to window size
  const displayData = React.useMemo(() => {
    if (windowSize === '15') return data.slice(-15);
    if (windowSize === '25') return data.slice(-25);
    return data;
  }, [data, windowSize]);

  // Color Constants
  const colors = {
    vibration: isDark ? '#34d399' : '#059669', // Emerald
    temperature: isDark ? '#fbbf24' : '#d97706', // Amber
    rpm: isDark ? '#38bdf8' : '#0284c7', // Sky
    acoustic: isDark ? '#c084fc' : '#7c3aed', // Purple
    grid: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.08)',
    axisText: isDark ? '#94a3b8' : '#475569',
    warnLine: isDark ? '#fbbf24' : '#d97706',
    critLine: isDark ? '#fb7185' : '#e11d48',
  };

  const channelButtons: { key: ChartChannelView; label: string; icon: React.ElementType }[] = [
    { key: 'all', label: 'All Channels', icon: Layers },
    { key: 'vibration', label: 'Vibration', icon: Activity },
    { key: 'temperature', label: 'Temperature', icon: Thermometer },
    { key: 'rpm', label: 'Speed RPM', icon: Gauge },
    { key: 'acoustic', label: 'Acoustic dB', icon: Volume2 },
  ];

  return (
    <div className="rounded-xl bg-white dark:bg-[#0d121e] border border-slate-200/90 dark:border-slate-800/80 p-5 shadow-sm dark:shadow-none theme-transition">
      {/* Top Header & Channel Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800/80">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 uppercase font-mono tracking-wider">
              Continuous Sensor Telemetry Stream
            </h3>
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isStreaming ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                }`}
              />
              {isStreaming ? `LIVE (${(sampleIntervalMs / 1000).toFixed(1)}s)` : 'PAUSED'}
            </div>
            <DemoTag label="ESP32 EMULATED" />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Synchronized high-speed multi-channel time-series monitoring with real-time threshold boundary lines
          </p>
        </div>

        {/* Streaming Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Pause / Play Button */}
          <button
            onClick={onToggleStreaming}
            className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
              isStreaming
                ? 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/10 dark:hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
                : 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
            }`}
            title={isStreaming ? 'Pause live stream updates' : 'Resume live stream updates'}
          >
            {isStreaming ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>Pause Stream</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>Resume Stream</span>
              </>
            )}
          </button>

          {/* Reset Buffer */}
          <button
            onClick={onClearBuffer}
            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
            title="Reset telemetry buffer"
            aria-label="Reset telemetry buffer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {/* Window size buttons */}
          <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] font-mono">
            {(['15', '25', 'all'] as const).map((sz) => (
              <button
                key={sz}
                onClick={() => setWindowSize(sz)}
                className={`px-2 py-0.5 rounded-md font-medium transition-colors cursor-pointer ${
                  windowSize === sz
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {sz === 'all' ? 'All' : `${sz} pts`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Channel Switcher Tabs */}
      <div className="flex items-center gap-1.5 py-3 overflow-x-auto no-scrollbar">
        {channelButtons.map((tab) => {
          const TabIcon = tab.icon;
          const isSelected = activeChannel === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveChannel(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                isSelected
                  ? 'bg-emerald-50 dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 dark:border-emerald-500/40 shadow-xs'
                  : 'bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 border border-slate-200 dark:border-slate-800'
              }`}
            >
              <TabIcon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {tab.key !== 'all' && (
                <span className="text-[10px] text-slate-400">
                  ({thresholds[tab.key as SensorType].unit})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Main Chart Canvas */}
      <div className="h-80 w-full mt-2">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={displayData}
            margin={{ top: 15, right: 28, left: 0, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} />
            <XAxis
              dataKey="time"
              stroke={colors.axisText}
              fontSize={11}
              fontFamily="var(--font-mono)"
              tickLine={false}
              interval="preserveStartEnd"
              minTickGap={28}
              padding={{ left: 10, right: 16 }}
            />

            {/* Render conditional Y-Axes based on Channel Selection */}
            {activeChannel === 'all' && (
              <>
                <YAxis
                  yAxisId="left"
                  stroke={colors.vibration}
                  fontSize={11}
                  fontFamily="var(--font-mono)"
                  tickLine={false}
                  domain={[0, 8]}
                  unit=" mm/s"
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  stroke={colors.temperature}
                  fontSize={11}
                  fontFamily="var(--font-mono)"
                  tickLine={false}
                  domain={[20, 100]}
                  unit=" °C"
                />
              </>
            )}

            {activeChannel === 'vibration' && (
              <YAxis
                stroke={colors.vibration}
                fontSize={11}
                fontFamily="var(--font-mono)"
                tickLine={false}
                domain={[0, Math.max(6, thresholds.vibration.critical + 1.5)]}
                unit=" mm/s"
              />
            )}

            {activeChannel === 'temperature' && (
              <YAxis
                stroke={colors.temperature}
                fontSize={11}
                fontFamily="var(--font-mono)"
                tickLine={false}
                domain={[30, Math.max(90, thresholds.temperature.critical + 10)]}
                unit=" °C"
              />
            )}

            {activeChannel === 'rpm' && (
              <YAxis
                stroke={colors.rpm}
                fontSize={11}
                fontFamily="var(--font-mono)"
                tickLine={false}
                domain={[
                  Math.round(thresholds.rpm.min),
                  Math.round(thresholds.rpm.max),
                ]}
                unit=" RPM"
              />
            )}

            {activeChannel === 'acoustic' && (
              <YAxis
                stroke={colors.acoustic}
                fontSize={11}
                fontFamily="var(--font-mono)"
                tickLine={false}
                domain={[45, Math.max(90, thresholds.acoustic.critical + 10)]}
                unit=" dB"
              />
            )}

            <Tooltip content={<LiveTooltip isDark={isDark} />} />
            <Legend
              wrapperStyle={{
                fontSize: '11px',
                fontFamily: 'var(--font-mono)',
                paddingTop: '8px',
              }}
            />

            {/* Threshold Reference Lines for Single Channel Views */}
            {activeChannel === 'vibration' && (
              <>
                <ReferenceLine
                  y={thresholds.vibration.warning}
                  stroke={colors.warnLine}
                  strokeDasharray="4 4"
                  label={{
                    value: `Warn Limit (${thresholds.vibration.warning} mm/s)`,
                    fill: colors.warnLine,
                    fontSize: 10,
                    fontFamily: 'var(--font-mono)',
                    position: 'insideTopLeft',
                  }}
                />
                <ReferenceLine
                  y={thresholds.vibration.critical}
                  stroke={colors.critLine}
                  strokeDasharray="4 4"
                  label={{
                    value: `Critical ISO Limit (${thresholds.vibration.critical} mm/s)`,
                    fill: colors.critLine,
                    fontSize: 10,
                    fontFamily: 'var(--font-mono)',
                    position: 'insideTopLeft',
                  }}
                />
              </>
            )}

            {activeChannel === 'temperature' && (
              <>
                <ReferenceLine
                  y={thresholds.temperature.warning}
                  stroke={colors.warnLine}
                  strokeDasharray="4 4"
                  label={{
                    value: `Warn Limit (${thresholds.temperature.warning} °C)`,
                    fill: colors.warnLine,
                    fontSize: 10,
                    fontFamily: 'var(--font-mono)',
                    position: 'insideTopLeft',
                  }}
                />
                <ReferenceLine
                  y={thresholds.temperature.critical}
                  stroke={colors.critLine}
                  strokeDasharray="4 4"
                  label={{
                    value: `Critical Limit (${thresholds.temperature.critical} °C)`,
                    fill: colors.critLine,
                    fontSize: 10,
                    fontFamily: 'var(--font-mono)',
                    position: 'insideTopLeft',
                  }}
                />
              </>
            )}

            {activeChannel === 'rpm' && (
              <>
                <ReferenceLine
                  y={thresholds.rpm.warning}
                  stroke={colors.warnLine}
                  strokeDasharray="4 4"
                  label={{
                    value: `Speed Warning (${thresholds.rpm.warning} RPM)`,
                    fill: colors.warnLine,
                    fontSize: 10,
                    fontFamily: 'var(--font-mono)',
                    position: 'insideTopLeft',
                  }}
                />
                <ReferenceLine
                  y={thresholds.rpm.critical}
                  stroke={colors.critLine}
                  strokeDasharray="4 4"
                  label={{
                    value: `Speed Critical (${thresholds.rpm.critical} RPM)`,
                    fill: colors.critLine,
                    fontSize: 10,
                    fontFamily: 'var(--font-mono)',
                    position: 'insideTopLeft',
                  }}
                />
              </>
            )}

            {activeChannel === 'acoustic' && (
              <>
                <ReferenceLine
                  y={thresholds.acoustic.warning}
                  stroke={colors.warnLine}
                  strokeDasharray="4 4"
                  label={{
                    value: `Warn Limit (${thresholds.acoustic.warning} dB)`,
                    fill: colors.warnLine,
                    fontSize: 10,
                    fontFamily: 'var(--font-mono)',
                    position: 'insideTopLeft',
                  }}
                />
                <ReferenceLine
                  y={thresholds.acoustic.critical}
                  stroke={colors.critLine}
                  strokeDasharray="4 4"
                  label={{
                    value: `Critical Limit (${thresholds.acoustic.critical} dB)`,
                    fill: colors.critLine,
                    fontSize: 10,
                    fontFamily: 'var(--font-mono)',
                    position: 'insideTopLeft',
                  }}
                />
              </>
            )}

            {/* Lines Configuration */}
            {(activeChannel === 'all' || activeChannel === 'vibration') && (
              <Line
                yAxisId={activeChannel === 'all' ? 'left' : undefined}
                type="monotone"
                dataKey="vibration"
                name="Vibration RMS (mm/s)"
                stroke={colors.vibration}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 5, fill: colors.vibration }}
                isAnimationActive={false}
              />
            )}

            {(activeChannel === 'all' || activeChannel === 'temperature') && (
              <Line
                yAxisId={activeChannel === 'all' ? 'right' : undefined}
                type="monotone"
                dataKey="temperature"
                name="Temperature (°C)"
                stroke={colors.temperature}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 5, fill: colors.temperature }}
                isAnimationActive={false}
              />
            )}

            {activeChannel === 'rpm' && (
              <Line
                type="monotone"
                dataKey="rpm"
                name="Motor Speed (RPM)"
                stroke={colors.rpm}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 5, fill: colors.rpm }}
                isAnimationActive={false}
              />
            )}

            {activeChannel === 'acoustic' && (
              <Line
                type="monotone"
                dataKey="acoustic"
                name="Acoustic Sound (dB)"
                stroke={colors.acoustic}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 5, fill: colors.acoustic }}
                isAnimationActive={false}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Chart Footer Diagnostics */}
      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span>Buffer capacity: {data.length} telemetry frames loaded</span>
        </div>
        <div className="flex items-center gap-3">
          <span>Dashed Gold: Warning Threshold</span>
          <span>•</span>
          <span className="text-rose-500">Dashed Crimson: Critical Threshold</span>
        </div>
      </div>
    </div>
  );
};
