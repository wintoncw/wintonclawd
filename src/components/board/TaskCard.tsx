'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Calendar, AlertCircle, AlertTriangle } from 'lucide-react';
import { Task, PRIORITY_COLORS } from '@/lib/types';
import { formatDate, isOverdue, cn } from '@/lib/utils';
import { useTaskStore } from '@/stores/taskStore';

interface TaskCardProps {
  task: Task;
  onClick: () => void;
}

export default function TaskCard({ task, onClick }: TaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });
  const workers = useTaskStore((s) => s.workers);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const overdue = isOverdue(task.dueDate);
  const assignedWorkers = task.assignedWorkers || [];
  const hasWorkers = assignedWorkers.length > 0;
  const hasStaleWorker = assignedWorkers.some((w) => workers[w.workerId]?.isStale);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'group cursor-pointer rounded-lg border border-gray-200 bg-white p-3 shadow-sm transition-shadow hover:shadow-md dark:border-gray-700 dark:bg-gray-900',
        isDragging && 'opacity-0',
        overdue && 'border-red-300 dark:border-red-700',
        hasWorkers && !hasStaleWorker && 'ring-2 ring-blue-400/50 animate-pulse',
        hasStaleWorker && 'ring-2 ring-yellow-400/50'
      )}
      onClick={onClick}
    >
      <div className="flex items-start gap-2">
        <button
          className="mt-0.5 cursor-grab touch-none rounded p-0.5 text-gray-400 opacity-0 transition-opacity group-hover:opacity-100 active:cursor-grabbing"
          {...attributes}
          {...listeners}
          aria-label="Drag to reorder"
          onClick={(e) => e.stopPropagation()}
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium text-sm truncate">{task.title}</span>
            {task.priority !== 'none' && (
              <span className={cn('shrink-0 rounded px-1.5 py-0.5 text-xs font-medium', PRIORITY_COLORS[task.priority])}>
                {task.priority}
              </span>
            )}
          </div>
          {task.description && (
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 line-clamp-2">{task.description}</p>
          )}
          {hasWorkers && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {assignedWorkers.map((w) => {
                const worker = workers[w.workerId];
                return (
                  <span
                    key={w.workerId}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium',
                      worker?.isStale
                        ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
                        : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                    )}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: worker?.color || '#3b82f6' }}
                    />
                    {w.workerName}
                    {worker?.isStale && <AlertTriangle className="h-2.5 w-2.5" />}
                  </span>
                );
              })}
            </div>
          )}
          {hasWorkers && assignedWorkers[0]?.status && (
            <p className="mt-1 text-[10px] italic text-blue-500 truncate">{assignedWorkers[0].status}</p>
          )}
          {task.dueDate && (
            <div className={cn('mt-2 flex items-center gap-1 text-xs', overdue ? 'text-red-500' : 'text-gray-400')}>
              {overdue ? <AlertCircle className="h-3 w-3" /> : <Calendar className="h-3 w-3" />}
              {formatDate(task.dueDate)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
