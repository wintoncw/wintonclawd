export interface Task {
  id: string;
  title: string;
  description?: string;
  status: 'todo' | 'in-progress' | 'done';
  priority: 'none' | 'low' | 'medium' | 'high';
  dueDate?: string;
  order: number;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
  assignedWorkers: AssignedWorker[];
}

export interface AssignedWorker {
  workerId: string;
  workerName: string;
  checkedInAt: string;
  lastHeartbeat: string;
  status?: string;
}

export type TaskStatus = Task['status'];
export type TaskPriority = Task['priority'];

export type ActivityState = 'idle' | 'active' | 'success' | 'warning' | 'error';

export interface Worker {
  workerId: string;
  workerName: string;
  color: string;
  taskIds: string[];
  checkedInAt: string;
  lastHeartbeat: string;
  currentStatus?: string;
  isStale: boolean;
}

export interface WorkHistoryEntry {
  id: string;
  type: 'checkin' | 'heartbeat' | 'complete' | 'abandon' | 'stale';
  taskId: string;
  taskTitle: string;
  workerId: string;
  workerName: string;
  timestamp: string;
  message?: string;
  durationMs?: number;
}

export const STALE_THRESHOLD_MS = 30 * 60 * 1000; // 30 minutes
export const AUTO_ABANDON_THRESHOLD_MS = 2 * 60 * 60 * 1000; // 2 hours

export const WORKER_COLORS = [
  '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981',
  '#06b6d4', '#f97316', '#6366f1', '#14b8a6', '#e11d48',
];

export interface BoardState {
  tasks: Task[];
  isLoading: boolean;
  activityState: ActivityState;
}

export interface Column {
  id: TaskStatus;
  title: string;
}

export const COLUMNS: Column[] = [
  { id: 'todo', title: 'Todo' },
  { id: 'in-progress', title: 'In Progress' },
  { id: 'done', title: 'Done' },
];

export const PRIORITY_COLORS: Record<TaskPriority, string> = {
  none: 'bg-gray-100 dark:bg-gray-800',
  low: 'bg-blue-100 dark:bg-blue-900/30',
  medium: 'bg-yellow-100 dark:bg-yellow-900/30',
  high: 'bg-red-100 dark:bg-red-900/30',
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  none: 'None',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};
