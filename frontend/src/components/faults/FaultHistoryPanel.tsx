import React from 'react';
import { History, Trash2, CheckCircle2, AlertTriangle, AlertCircle } from 'lucide-react';
import type { FaultHistoryEntry } from '../../types/diagnostics';

interface FaultHistoryPanelProps {
  history: FaultHistoryEntry[];
  onClearHistory: () => void;
}

export const FaultHistoryPanel: React.FC<FaultHistoryPanelProps> = ({
  history,
  onClearHistory,
}) => {
  return (
    <div className="rounded-xl bg-white dark:bg-[#0d121e] border border-slate-200/90 dark:border-slate-800/80 p-5 shadow-sm dark:shadow-none theme-transition flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-sky-50 dark:bg-sky-500/10 border border-sky-200 dark:border-sky-500/20 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0">
              <History className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 uppercase font-mono tracking-wider">
                Recent Detection History
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Chronological log of rule-based fault detections & escalations
              </p>
            </div>
          </div>

          {history.length > 0 && (
            <button
              onClick={onClearHistory}
              className="text-xs font-mono text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <div className="mt-3.5 max-h-64 overflow-y-auto space-y-2 pr-1">
          {history.length === 0 ? (
            <div className="py-8 text-center flex flex-col items-center justify-center text-slate-500 dark:text-slate-400">
              <CheckCircle2 className="w-7 h-7 text-emerald-600 dark:text-emerald-400 mb-2" />
              <p className="text-xs font-mono font-semibold text-slate-800 dark:text-slate-200">
                No Recent Detection History
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                New threshold-based fault events will appear here when triggered.
              </p>
            </div>
          ) : (
            history.map((item) => {
              const isCrit = item.severity === 'Critical';
              return (
                <div
                  key={item.id}
                  className="p-2.5 rounded-lg border border-slate-200/80 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/50 text-xs font-mono flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-2 min-w-0">
                    {isCrit ? (
                      <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-slate-900 dark:text-slate-100">
                          {item.faultName}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                          {item.machineName}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {item.triggerSummary}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span
                      className={`text-[10px] font-bold uppercase ${
                        isCrit
                          ? 'text-rose-700 dark:text-rose-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {item.severity} ({item.confidence}%)
                    </span>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      {item.timestamp}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
