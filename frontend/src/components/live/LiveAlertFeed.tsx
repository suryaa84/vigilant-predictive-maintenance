import React from 'react';
import {
  Bell,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Activity,
  Thermometer,
  Gauge,
  Volume2,
} from 'lucide-react';
import type { LiveAlertItem, SensorType } from '../../types/telemetry';
import { DemoTag } from '../common/DemoTag';

interface LiveAlertFeedProps {
  alerts: LiveAlertItem[];
  onClearAlerts: () => void;
}

export const LiveAlertFeed: React.FC<LiveAlertFeedProps> = ({
  alerts,
  onClearAlerts,
}) => {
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

  return (
    <div className="rounded-xl bg-white dark:bg-[#0d121e] border border-slate-200/90 dark:border-slate-800/80 p-5 shadow-sm dark:shadow-none flex flex-col justify-between theme-transition">
      <div>
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 flex items-center justify-center shrink-0">
              <Bell className="w-4.5 h-4.5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 uppercase font-mono tracking-wider">
                  Live Threshold Event Log
                </h3>
                <DemoTag label="REAL-TIME" />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Dynamic dispatch log of threshold boundary crossings
              </p>
            </div>
          </div>

          {alerts.length > 0 && (
            <button
              onClick={onClearAlerts}
              className="text-xs font-mono text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Clear event log"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Clear Log</span>
            </button>
          )}
        </div>

        {/* Alerts List */}
        <div className="mt-3.5 space-y-2 max-h-72 overflow-y-auto pr-1">
          {alerts.length === 0 ? (
            <div className="py-8 text-center flex flex-col items-center justify-center text-slate-500 dark:text-slate-400">
              <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mb-2.5">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <p className="text-xs font-mono font-medium text-slate-800 dark:text-slate-200">
                All Telemetry Streams Nominal
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-xs mt-1">
                Zero active threshold violations detected in current live buffer.
              </p>
            </div>
          ) : (
            alerts.map((alert) => {
              const isCrit = alert.level === 'critical';
              const Icon = getSensorIcon(alert.sensor);

              return (
                <div
                  key={alert.id}
                  className={`p-3 rounded-lg border text-xs font-mono transition-all animate-in fade-in slide-in-from-top-1 ${
                    isCrit
                      ? 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-300/80 dark:border-rose-500/30 text-rose-900 dark:text-rose-200'
                      : 'bg-amber-50/40 dark:bg-amber-950/20 border-amber-300/80 dark:border-amber-500/30 text-amber-900 dark:text-amber-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-semibold">
                      {isCrit ? (
                        <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      )}
                      <span>{alert.sensorName}</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded font-bold uppercase border ${
                          isCrit
                            ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-500/40'
                            : 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-500/40'
                        }`}
                      >
                        {alert.level}
                      </span>
                      <span className="text-[10px] text-slate-400">{alert.timestamp}</span>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-700 dark:text-slate-300 mt-1 leading-snug">
                    {alert.message}
                  </p>

                  <div className="mt-1.5 pt-1.5 border-t border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <Icon className="w-3 h-3 text-slate-400" />
                      Reading: {alert.value} {alert.unit}
                    </span>
                    <span>Threshold Limit: {alert.threshold} {alert.unit}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Footer Info */}
      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
        <span>Log retention: last 25 threshold events</span>
        <span>Simulated Edge Dispatcher</span>
      </div>
    </div>
  );
};
