'use client';

import { TaskPriority, TaskStatus, PRIORITY_LABELS } from '@/lib/types';

interface TaskFormProps {
  title: string;
  description: string;
  priority: TaskPriority;
  dueDate: string;
  status: TaskStatus;
  onTitleChange: (v: string) => void;
  onDescriptionChange: (v: string) => void;
  onPriorityChange: (v: TaskPriority) => void;
  onDueDateChange: (v: string) => void;
  onStatusChange: (v: TaskStatus) => void;
}

export default function TaskForm({
  title, description, priority, dueDate, status,
  onTitleChange, onDescriptionChange, onPriorityChange, onDueDateChange, onStatusChange,
}: TaskFormProps) {
  const inputClass = 'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500';

  return (
    <div className="flex flex-col gap-4">
      <div>
        <label className="mb-1 block text-sm font-medium">Title *</label>
        <input
          className={inputClass}
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="Task title"
          autoFocus
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Description</label>
        <textarea
          className={`${inputClass} min-h-[80px] resize-y`}
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          placeholder="Optional description"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="mb-1 block text-sm font-medium">Priority</label>
          <select className={inputClass} value={priority} onChange={(e) => onPriorityChange(e.target.value as TaskPriority)}>
            {(Object.entries(PRIORITY_LABELS) as [TaskPriority, string][]).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Status</label>
          <select className={inputClass} value={status} onChange={(e) => onStatusChange(e.target.value as TaskStatus)}>
            <option value="todo">Todo</option>
            <option value="in-progress">In Progress</option>
            <option value="done">Done</option>
          </select>
        </div>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Due Date</label>
        <input
          type="date"
          className={inputClass}
          value={dueDate}
          onChange={(e) => onDueDateChange(e.target.value)}
        />
      </div>
    </div>
  );
}
