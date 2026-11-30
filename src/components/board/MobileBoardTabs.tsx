'use client';

import { TaskStatus, COLUMNS } from '@/lib/types';

interface MobileBoardTabsProps {
  activeColumn: TaskStatus;
  onColumnChange: (status: TaskStatus) => void;
  taskCounts: Record<TaskStatus, number>;
}

export function MobileBoardTabs({ activeColumn, onColumnChange, taskCounts }: MobileBoardTabsProps) {
  return (
    <div className="flex border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
      {COLUMNS.map((col) => {
        const isActive = activeColumn === col.id;
        return (
          <button
            key={col.id}
            onClick={() => onColumnChange(col.id)}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors relative ${
              isActive
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            <span className="flex items-center justify-center gap-2">
              {col.title}
              <span
                className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-medium rounded-full ${
                  isActive
                    ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/50 dark:text-blue-400'
                    : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                }`}
              >
                {taskCounts[col.id]}
              </span>
            </span>
            {isActive && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 dark:bg-blue-400" />
            )}
          </button>
        );
      })}
    </div>
  );
}
