'use client';

import { LogIn, Heart, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { WorkHistoryEntry } from '@/lib/types';
import { cn } from '@/lib/utils';

const typeConfig = {
  checkin: { icon: LogIn, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/20', label: 'Check-in' },
  heartbeat: { icon: Heart, color: 'text-gray-400', bg: 'bg-gray-50 dark:bg-gray-800', label: 'Heartbeat' },
  complete: { icon: CheckCircle, color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-900/20', label: 'Complete' },
  abandon: { icon: XCircle, color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-900/20', label: 'Abandon' },
  stale: { icon: AlertTriangle, color: 'text-yellow-500', bg: 'bg-yellow-50 dark:bg-yellow-900/20', label: 'Stale' },
};

function formatTime(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  });
}

function formatDurationMs(ms?: number): string {
  if (!ms) return '';
  const mins = Math.floor(ms / 60000);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
}

export default function HistoryEntry({ entry }: { entry: WorkHistoryEntry }) {
  const config = typeConfig[entry.type];
  const Icon = config.icon;

  return (
    <div className={cn('flex items-start gap-3 rounded-lg px-3 py-2', config.bg)}>
      <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', config.color)} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-sm">
          <span className="font-medium truncate">{entry.workerName}</span>
          <span className={cn('rounded px-1.5 py-0.5 text-[10px] font-medium', config.color)}>{config.label}</span>
          {entry.durationMs && (
            <span className="text-xs text-gray-400">{formatDurationMs(entry.durationMs)}</span>
          )}
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{entry.taskTitle}</p>
        {entry.message && (
          <p className="mt-0.5 text-xs text-gray-400 italic truncate">{entry.message}</p>
        )}
      </div>
      <span className="shrink-0 text-[10px] text-gray-400">{formatTime(entry.timestamp)}</span>
    </div>
  );
}
