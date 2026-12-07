import React, { useState } from 'react';
import {
  Activity,
  Sliders,
  Flame,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import type { Machine } from '../types';
import type { SensorType } from '../types/telemetry';
import { DEMO_MACHINES } from '../data/mockData';
import { useLiveTelemetry } from '../hooks/useLiveTelemetry';
import { LiveSensorMetricCard } from '../components/live/LiveSensorMetricCard';
import { LiveSensorChart } from '../components/live/LiveSensorChart';
import { LiveAlertFeed } from '../components/live/LiveAlertFeed';
import { SensorConnectionStatus } from '../components/live/SensorConnectionStatus';
import { ThresholdSettingsModal } from '../components/live/ThresholdSettingsModal';
import { StatusPill } from '../components/common/StatusPill';
import { DemoTag } from '../components/common/DemoTag';

interface LiveMonitoringPageProps {
  machine: Machine;
  onSelectMachine: (machine: Machine) => void;
}

export const LiveMonitoringPage: React.FC<LiveMonitoringPageProps> = ({
  machine,
  onSelectMachine,
}) => {
  const [thresholdModalOpen, setThresholdModalOpen] = useState(false);
  const [modalFocusSensor, setModalFocusSensor] = useState<SensorType | null>(null);

  const {
    readings,
    thresholds,
    stats,
    overallMachineStatus,
    alerts,
    lastUpdated,
    isStreaming,
    sampleIntervalMs,
    anomalyMode,
    toggleStreaming,
    setSampleIntervalMs,
    toggleAnomalyMode,
    updateThreshold,
    resetThresholdsToDefault,
    clearAlerts,
    clearBuffer,
  } = useLiveTelemetry({
    machineId: machine.id,
    defaultIntervalMs: 1500,
  });

  const handleOpenThresholdModal = (sensor?: SensorType) => {
    setModalFocusSensor(sensor || null);
    setThresholdModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* 1. Hardware Stream Connection Strip */}
      <SensorConnectionStatus
        machine={machine}
        overallStatus={overallMachineStatus}
        lastUpdated={lastUpdated}
        isStreaming={isStreaming}
        sampleIntervalMs={sampleIntervalMs}
      />

      {/* 2. Top Header & Target Machinery Strip */}
      <div className="rounded-xl bg-white dark:bg-[#0d121e] border border-slate-200/90 dark:border-slate-800/80 p-5 shadow-sm dark:shadow-none theme-transition">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 flex items-center justify-center text-emerald-700 dark:text-emerald-400 shrink-0">
              <Activity className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight font-mono">
                  {machine.name} • Live Ingestion Stream
                </h1>
                <StatusPill status={overallMachineStatus === 'normal' ? 'healthy' : overallMachineStatus} />
                <DemoTag label="SIMULATED EDGE FEED" />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {machine.type} • {machine.location} • Tag:{' '}
                <span className="font-mono text-slate-700 dark:text-slate-300">{machine.tag}</span>
              </p>
            </div>
          </div>

          {/* Quick Machine Switch Buttons */}
          <div className="flex items-center gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-mono self-start lg:self-auto overflow-x-auto max-w-full">
            <span className="text-[10px] uppercase text-slate-400 px-2 font-semibold hidden sm:inline">
              Asset:
            </span>
            {DEMO_MACHINES.map((m) => {
              const isSelected = m.id === machine.id;
              return (
                <button
                  key={m.id}
                  onClick={() => onSelectMachine(m)}
                  className={`px-2.5 py-1 rounded-md transition-all font-medium whitespace-nowrap cursor-pointer ${
                    isSelected
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs font-bold border border-slate-200/80 dark:border-slate-700'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {m.name.replace('Demo ', '')}
                </button>
              );
            })}
          </div>
        </div>

        {/* Action & Simulation Control Bar */}
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
          <div className="flex items-center gap-2 flex-wrap">
            {/* Anomaly Testing Button */}
            <button
              onClick={toggleAnomalyMode}
              className={`px-3 py-1.5 rounded-lg border font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                anomalyMode
                  ? 'bg-rose-500 text-white border-rose-600 shadow-rose-500/20 shadow-md animate-pulse'
                  : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
              title="Inject synthetic harmonic defect spike to test threshold alert rules"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>{anomalyMode ? 'Anomaly Injected (Active)' : 'Simulate Anomaly'}</span>
            </button>

            {/* Threshold Configuration Button */}
            <button
              onClick={() => handleOpenThresholdModal()}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Configure Thresholds</span>
            </button>
          </div>

          {/* Sampling Rate Selector */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">Stream Rate:</span>
            <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px]">
              {[1000, 1500, 2500].map((ms) => (
                <button
                  key={ms}
                  onClick={() => setSampleIntervalMs(ms)}
                  className={`px-2 py-0.5 rounded-md font-medium transition-colors cursor-pointer ${
                    sampleIntervalMs === ms
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {(ms / 1000).toFixed(1)}s
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Four Live Sensor Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <LiveSensorMetricCard
          sensor="vibration"
          stats={stats.vibration}
          threshold={thresholds.vibration}
          isStreaming={isStreaming}
          onOpenThresholdModal={handleOpenThresholdModal}
        />
        <LiveSensorMetricCard
          sensor="temperature"
          stats={stats.temperature}
          threshold={thresholds.temperature}
          isStreaming={isStreaming}
          onOpenThresholdModal={handleOpenThresholdModal}
        />
        <LiveSensorMetricCard
          sensor="rpm"
          stats={stats.rpm}
          threshold={thresholds.rpm}
          isStreaming={isStreaming}
          onOpenThresholdModal={handleOpenThresholdModal}
        />
        <LiveSensorMetricCard
          sensor="acoustic"
          stats={stats.acoustic}
          threshold={thresholds.acoustic}
          isStreaming={isStreaming}
          onOpenThresholdModal={handleOpenThresholdModal}
        />
      </div>

      {/* 4. Live Sensor Time-Series Chart */}
      <LiveSensorChart
        data={readings}
        thresholds={thresholds}
        isStreaming={isStreaming}
        sampleIntervalMs={sampleIntervalMs}
        onToggleStreaming={toggleStreaming}
        onClearBuffer={clearBuffer}
      />

      {/* 5. Bottom Diagnostics: Alert Feed & Threshold Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Live Event Log (7 Cols) */}
        <div className="lg:col-span-7">
          <LiveAlertFeed alerts={alerts} onClearAlerts={clearAlerts} />
        </div>

        {/* Right: Active Thresholds Reference Matrix (5 Cols) */}
        <div className="lg:col-span-5 rounded-xl bg-white dark:bg-[#0d121e] border border-slate-200/90 dark:border-slate-800/80 p-5 shadow-sm dark:shadow-none flex flex-col justify-between theme-transition">
          <div>
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-sky-50 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-500/20 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 uppercase font-mono tracking-wider">
                    Threshold Matrix
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Industrial safety limit definitions
                  </p>
                </div>
              </div>

              <button
                onClick={() => handleOpenThresholdModal()}
                className="text-xs font-mono text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300 font-semibold cursor-pointer"
              >
                Edit Limits
              </button>
            </div>

            <div className="mt-3.5 divide-y divide-slate-100 dark:divide-slate-800/80 text-xs font-mono">
              {(['vibration', 'temperature', 'rpm', 'acoustic'] as SensorType[]).map(
                (sensor) => {
                  const cfg = thresholds[sensor];
                  const latestPoint = readings[readings.length - 1];
                  const rawVal =
                    sensor === 'vibration'
                      ? latestPoint?.vibration
                      : sensor === 'temperature'
                      ? latestPoint?.temperature
                      : sensor === 'rpm'
                      ? latestPoint?.rpm
                      : latestPoint?.acoustic;
                  const formattedVal =
                    typeof rawVal === 'number'
                      ? rawVal.toFixed(sensor === 'vibration' ? 2 : sensor === 'rpm' ? 0 : 1)
                      : '--';

                  return (
                    <div key={sensor} className="py-2.5 flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          {cfg.name}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">
                          Current: {formattedVal} {cfg.unit}
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="flex items-center gap-2 justify-end">
                          <span className="text-amber-700 dark:text-amber-400 font-semibold text-[11px]">
                            Warn: {cfg.warning}
                          </span>
                          <span className="text-slate-300 dark:text-slate-600">/</span>
                          <span className="text-rose-700 dark:text-rose-400 font-semibold text-[11px]">
                            Crit: {cfg.critical}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">{cfg.standard}</div>
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              ISO 10816-3 Class II Active Profile
            </span>
            <span>Simulated Limits</span>
          </div>
        </div>
      </div>

      {/* 6. Threshold Configuration Modal */}
      <ThresholdSettingsModal
        isOpen={thresholdModalOpen}
        onClose={() => setThresholdModalOpen(false)}
        thresholds={thresholds}
        onUpdateThreshold={updateThreshold}
        onResetDefaults={resetThresholdsToDefault}
        focusSensor={modalFocusSensor}
      />
    </div>
  );
};
