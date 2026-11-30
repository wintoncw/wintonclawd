'use client';

import { useState, useEffect, useMemo } from 'react';
import { Archive, RotateCcw, Trash2, Search } from 'lucide-react';
import { useTaskStore } from '@/stores/taskStore';
import { formatDate, cn } from '@/lib/utils';
import { PRIORITY_COLORS, PRIORITY_LABELS } from '@/lib/types';

const STATUS_LABELS: Record<string, string> = {
  'todo': 'Todo',
  'in-progress': 'In Progress',
  'done': 'Done',
};

export default function ArchivePage() {
  const archivedTasks = useTaskStore((s) => s.archivedTasks);
  const loadArchivedTasks = useTaskStore((s) => s.loadArchivedTasks);
  const restoreTask = useTaskStore((s) => s.restoreTask);
  const permanentlyDeleteTask = useTaskStore((s) => s.permanentlyDeleteTask);
  const userId = useTaskStore((s) => s.userId);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (userId) {
      loadArchivedTasks();
    }
  }, [userId, loadArchivedTasks]);

  const filtered = useMemo(() => {
    if (!search.trim()) return archivedTasks;
    const q = search.toLowerCase();
    return archivedTasks.filter(
      (t) => t.title.toLowerCase().includes(q) || t.description?.toLowerCase().includes(q)
    );
  }, [archivedTasks, search]);

  const handleDelete = (id: string) => {
    if (confirm('Permanently delete this task? This cannot be undone.')) {
      permanentlyDeleteTask(id);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex items-center gap-3">
        <Archive className="h-6 w-6 text-gray-400" />
        <h1 className="text-2xl font-bold">Archive</h1>
        <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-sm text-gray-600 dark:bg-gray-800 dark:text-gray-400">
          {archivedTasks.length}
        </span>
      </div>

      {archivedTasks.length > 0 && (
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search archived tasks..."
            className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-10 pr-4 text-sm focus:border-blue-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900"
          />
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <Archive className="mb-3 h-12 w-12" />
          <p className="text-lg font-medium">
            {archivedTasks.length === 0 ? 'No archived tasks' : 'No matching tasks'}
          </p>
          <p className="text-sm">
            {archivedTasks.length === 0
              ? 'Tasks you archive from the board will appear here.'
              : 'Try a different search term.'}
          </p>
        </div>
      ) : (
        <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
          {filtered.map((task) => (
            <div
              key={task.id}
              className="mb-4 break-inside-avoid rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900"
            >
              <div className="mb-2 flex items-start justify-between gap-2">
                <h3 className="font-semibold leading-tight">{task.title}</h3>
                {task.priority !== 'none' && (
                  <span
                    className={cn(
                      'shrink-0 rounded-full px-2 py-0.5 text-xs font-medium',
                      PRIORITY_COLORS[task.priority]
                    )}
                  >
                    {PRIORITY_LABELS[task.priority]}
                  </span>
                )}
              </div>

              {task.description && (
                <p className="mb-3 text-sm text-gray-600 dark:text-gray-400 line-clamp-4">
                  {task.description}
                </p>
              )}

              <div className="mb-3 flex flex-wrap gap-2 text-xs text-gray-500">
                <span className="rounded bg-gray-100 px-1.5 py-0.5 dark:bg-gray-800">
                  {STATUS_LABELS[task.status] || task.status}
                </span>
                {task.dueDate && (
                  <span>Due {formatDate(task.dueDate)}</span>
                )}
                {task.archivedAt && (
                  <span>Archived {formatDate(task.archivedAt)}</span>
                )}
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => restoreTask(task.id)}
                  className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/20"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restore
                </button>
                <button
                  onClick={() => handleDelete(task.id)}
                  className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete forever
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
