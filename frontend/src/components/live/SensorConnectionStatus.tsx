import React from 'react';
import { Radio, Wifi, Cpu, Clock, CheckCircle2, AlertTriangle, AlertCircle, PauseCircle } from 'lucide-react';
import type { Machine } from '../../types';
import type { SensorHealthStatus } from '../../types/telemetry';
import { DemoTag } from '../common/DemoTag';

interface SensorConnectionStatusProps {
  machine: Machine;
  overallStatus: SensorHealthStatus;
  lastUpdated: string;
  isStreaming: boolean;
  sampleIntervalMs: number;
}

export const SensorConnectionStatus: React.FC<SensorConnectionStatusProps> = ({
  machine,
  overallStatus,
  lastUpdated,
  isStreaming,
  sampleIntervalMs,
}) => {
  const getStatusIndicator = () => {
    if (!isStreaming) {
      return {
        label: 'STREAM PAUSED',
        badgeClass: 'bg-slate-200/70 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-300 dark:border-slate-700',
        dotClass: 'bg-slate-400',
        solidDotClass: 'bg-slate-400',
        icon: PauseCircle,
      };
    }

    switch (overallStatus) {
      case 'critical':
        return {
          label: 'CRITICAL THRESHOLD BREACH',
          badgeClass: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/30',
          dotClass: 'bg-rose-500 animate-ping',
          solidDotClass: 'bg-rose-500',
          icon: AlertCircle,
        };
      case 'warning':
        return {
          label: 'THRESHOLD WARNING',
          badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30',
          dotClass: 'bg-amber-500 animate-pulse',
          solidDotClass: 'bg-amber-500',
          icon: AlertTriangle,
        };
      case 'normal':
      default:
        return {
          label: 'CONNECTED (SIMULATED)',
          badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
          dotClass: 'bg-emerald-500',
          solidDotClass: 'bg-emerald-500',
          icon: CheckCircle2,
        };
    }
  };

  const statusInfo = getStatusIndicator();
  const StatusIcon = statusInfo.icon;

  return (
    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/90 dark:border-slate-800/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs font-mono theme-transition">
      {/* Left: Node & Machine Identifier */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            {isStreaming && <span className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${statusInfo.dotClass}`} />}
            <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${statusInfo.solidDotClass}`} />
          </span>

          <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            {machine.telemetryNode.name}
          </span>
        </div>

        <div className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold flex items-center gap-1 ${statusInfo.badgeClass}`}>
          <StatusIcon className="w-3 h-3" />
          <span>{statusInfo.label}</span>
        </div>

        <DemoTag label="MOCK TELEMETRY" />
      </div>

      {/* Right: Technical Telemetry Parameters */}
      <div className="flex items-center gap-4 flex-wrap text-slate-600 dark:text-slate-400 text-[11px]">
        <div className="flex items-center gap-1.5">
          <Wifi className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>RSSI: {machine.telemetryNode.rssi || '-54 dBm (Virtual)'}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <Cpu className="w-3.5 h-3.5 text-slate-400" />
          <span>ADC: 1,000 Hz / 16-bit</span>
        </div>

        <div className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-slate-400" />
          <span>
            Tick: {(sampleIntervalMs / 1000).toFixed(1)}s • Last: <strong className="text-slate-800 dark:text-slate-200">{lastUpdated}</strong>
          </span>
        </div>
      </div>
    </div>
  );
};
