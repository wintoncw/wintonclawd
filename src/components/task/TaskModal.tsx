'use client';

import { useState, useEffect } from 'react';
import { X, Archive } from 'lucide-react';
import { Task, TaskPriority, TaskStatus } from '@/lib/types';
import { useTaskStore } from '@/stores/taskStore';
import TaskForm from './TaskForm';

interface TaskModalProps {
  task?: Task | null;
  defaultStatus?: TaskStatus;
  open: boolean;
  onClose: () => void;
}

export default function TaskModal({ task, defaultStatus = 'todo', open, onClose }: TaskModalProps) {
  const addTask = useTaskStore((s) => s.addTask);
  const updateTask = useTaskStore((s) => s.updateTask);
  const archiveTask = useTaskStore((s) => s.archiveTask);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('none');
  const [dueDate, setDueDate] = useState('');
  const [status, setStatus] = useState<TaskStatus>(defaultStatus);

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description || '');
      setPriority(task.priority);
      setDueDate(task.dueDate || '');
      setStatus(task.status);
    } else {
      setTitle('');
      setDescription('');
      setPriority('none');
      setDueDate('');
      setStatus(defaultStatus);
    }
  }, [task, defaultStatus, open]);

  if (!open) return null;

  const handleSubmit = () => {
    if (!title.trim()) return;
    if (task) {
      updateTask(task.id, { title: title.trim(), description: description.trim() || undefined, priority, dueDate: dueDate || undefined, status });
    } else {
      addTask(title.trim(), description.trim() || undefined, priority, dueDate || undefined, status);
    }
    onClose();
  };

  const handleArchive = () => {
    if (task && confirm('Archive this task?')) {
      archiveTask(task.id);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl dark:bg-gray-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{task ? 'Edit Task' : 'New Task'}</h2>
          <div className="flex items-center gap-2">
            {task && (
              <button onClick={handleArchive} className="rounded-lg p-1.5 text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20" aria-label="Archive task">
                <Archive className="h-4 w-4" />
              </button>
            )}
            <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800" aria-label="Close">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <TaskForm
          title={title} description={description} priority={priority} dueDate={dueDate} status={status}
          onTitleChange={setTitle} onDescriptionChange={setDescription} onPriorityChange={setPriority}
          onDueDateChange={setDueDate} onStatusChange={setStatus}
        />
        <div className="mt-6 flex justify-end gap-3">
          <button onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-800">
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!title.trim()}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {task ? 'Save' : 'Create'}
          </button>
        </div>
      </div>
    </div>
  );
}
