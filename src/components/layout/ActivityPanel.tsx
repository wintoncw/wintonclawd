'use client';

import { Clock, AlertTriangle, User } from 'lucide-react';
import { useTaskStore } from '@/stores/taskStore';
import { cn } from '@/lib/utils';

interface ActivityPanelProps {
  onClose: () => void;
}

function formatDuration(startIso: string): string {
  const ms = Date.now() - new Date(startIso).getTime();
  const mins = Math.floor(ms / 60000);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
}

export default function ActivityPanel({ onClose }: ActivityPanelProps) {
  const workers = useTaskStore((s) => s.workers);
  const tasks = useTaskStore((s) => s.tasks);
  const workerList = Object.values(workers);

  return (
    <div className="absolute left-0 top-full z-50 mt-2 w-80 rounded-xl border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-900">
      <div className="border-b border-gray-200 px-4 py-3 dark:border-gray-700">
        <h3 className="text-sm font-semibold">Active Workers</h3>
      </div>
      <div className="max-h-80 overflow-y-auto">
        {workerList.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-8 text-gray-400">
            <User className="h-6 w-6" />
            <p className="text-xs">No active workers</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-gray-800">
            {workerList.map((worker) => {
              const workerTasks = tasks.filter((t) => worker.taskIds.includes(t.id));
              return (
                <li key={worker.workerId} className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: worker.color }}
                    />
                    <span className="text-sm font-medium truncate">{worker.workerName}</span>
                    {worker.isStale && (
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-yellow-500" />
                    )}
                    <span className="ml-auto flex items-center gap-1 text-xs text-gray-400">
                      <Clock className="h-3 w-3" />
                      {formatDuration(worker.checkedInAt)}
                    </span>
                  </div>
                  {workerTasks.length > 0 && (
                    <div className="mt-1 space-y-0.5">
                      {workerTasks.map((t) => (
                        <p key={t.id} className="text-xs text-gray-500 dark:text-gray-400 truncate">
                          {t.title}
                        </p>
                      ))}
                    </div>
                  )}
                  {worker.currentStatus && (
                    <p className={cn(
                      'mt-1 text-xs italic',
                      worker.isStale ? 'text-yellow-500' : 'text-blue-500'
                    )}>
                      {worker.currentStatus}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
