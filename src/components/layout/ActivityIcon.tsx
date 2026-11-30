'use client';

import { useState, useRef, useEffect } from 'react';
import { Settings, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { useTaskStore } from '@/stores/taskStore';
import { cn } from '@/lib/utils';
import ActivityPanel from './ActivityPanel';

const stateConfig = {
  idle: {
    icon: Settings,
    color: 'text-gray-400 dark:text-gray-500',
    bgColor: 'bg-gray-100 dark:bg-gray-800',
    borderColor: 'border-gray-200 dark:border-gray-700',
    spin: false,
    dot: 'bg-gray-400 dark:bg-gray-500',
    label: 'Idle',
    labelColor: 'text-gray-500 dark:text-gray-400',
  },
  active: {
    icon: Settings,
    color: 'text-blue-600 dark:text-blue-400',
    bgColor: 'bg-blue-50 dark:bg-blue-950',
    borderColor: 'border-blue-200 dark:border-blue-800',
    spin: true,
    dot: 'bg-blue-500 animate-pulse',
    label: 'Working',
    labelColor: 'text-blue-600 dark:text-blue-400',
  },
  success: {
    icon: CheckCircle,
    color: 'text-green-600 dark:text-green-400',
    bgColor: 'bg-green-50 dark:bg-green-950',
    borderColor: 'border-green-200 dark:border-green-800',
    spin: false,
    dot: 'bg-green-500',
    label: 'Done',
    labelColor: 'text-green-600 dark:text-green-400',
  },
  warning: {
    icon: AlertTriangle,
    color: 'text-yellow-600 dark:text-yellow-400',
    bgColor: 'bg-yellow-50 dark:bg-yellow-950',
    borderColor: 'border-yellow-200 dark:border-yellow-700',
    spin: false,
    dot: 'bg-yellow-500 animate-pulse',
    label: 'Stale',
    labelColor: 'text-yellow-600 dark:text-yellow-400',
  },
  error: {
    icon: XCircle,
    color: 'text-red-600 dark:text-red-400',
    bgColor: 'bg-red-50 dark:bg-red-950',
    borderColor: 'border-red-200 dark:border-red-800',
    spin: false,
    dot: 'bg-red-500',
    label: 'Error',
    labelColor: 'text-red-600 dark:text-red-400',
  },
};

export default function ActivityIcon() {
  const activityState = useTaskStore((s) => s.activityState);
  const workers = useTaskStore((s) => s.workers);
  const [panelOpen, setPanelOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const workerCount = Object.keys(workers).length;
  const config = stateConfig[activityState];
  const Icon = config.icon;

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setPanelOpen(false);
      }
    }
    if (panelOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [panelOpen]);

  const titleMap = {
    idle: 'System idle',
    active: `${workerCount} worker${workerCount !== 1 ? 's' : ''} active`,
    success: 'Task completed',
    warning: 'Stale worker detected',
    error: 'Task abandoned',
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setPanelOpen(!panelOpen)}
        className={cn(
          'flex items-center gap-1.5 rounded-lg px-2 py-2 border transition-all sm:gap-2 sm:px-3',
          config.bgColor,
          config.borderColor,
          'hover:shadow-md'
        )}
        title={titleMap[activityState]}
        aria-label={titleMap[activityState]}
      >
        {/* Status dot */}
        <span className={cn('h-3 w-3 rounded-full flex-shrink-0', config.dot)} />

        {/* Icon */}
        <Icon className={cn('h-6 w-6 flex-shrink-0', config.color, config.spin && 'animate-spin')} />

        {/* Label - hidden on small screens */}
        <span className={cn('text-sm font-medium hidden sm:inline', config.labelColor)}>
          {config.label}
        </span>

        {/* Worker count badge */}
        {workerCount > 0 && (
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
            {workerCount}
          </span>
        )}
      </button>
      {panelOpen && <ActivityPanel onClose={() => setPanelOpen(false)} />}
    </div>
  );
}
