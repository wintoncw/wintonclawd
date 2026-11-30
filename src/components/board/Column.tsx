'use client';

import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus, Inbox } from 'lucide-react';
import { Task, TaskStatus } from '@/lib/types';
import TaskCard from './TaskCard';

interface ColumnProps {
  id: TaskStatus;
  title: string;
  tasks: Task[];
  onAddTask: () => void;
  onEditTask: (task: Task) => void;
}

export default function Column({ id, title, tasks, onAddTask, onEditTask }: ColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      className={`flex h-full flex-col rounded-xl bg-gray-50 dark:bg-gray-900/50 ${
        isOver ? 'ring-2 ring-blue-400' : ''
      }`}
    >
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold">{title}</h2>
          <span className="rounded-full bg-gray-200 px-2 py-0.5 text-xs font-medium dark:bg-gray-700">
            {tasks.length}
          </span>
        </div>
        <button
          onClick={onAddTask}
          className="rounded-lg p-1 hover:bg-gray-200 dark:hover:bg-gray-700"
          aria-label={`Add task to ${title}`}
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
      <div ref={setNodeRef} className="flex-1 overflow-y-auto px-3 pb-3">
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          <div className="flex flex-col gap-2">
            {tasks.length === 0 && (
              <div className="flex flex-col items-center gap-2 py-8 text-gray-400">
                <Inbox className="h-8 w-8" />
                <p className="text-xs">No tasks yet</p>
              </div>
            )}
            {tasks.map((task) => (
              <TaskCard key={task.id} task={task} onClick={() => onEditTask(task)} />
            ))}
          </div>
        </SortableContext>
      </div>
    </div>
  );
}
