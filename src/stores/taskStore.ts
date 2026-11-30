'use client';

import { create } from 'zustand';
import { persist, subscribeWithSelector } from 'zustand/middleware';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { Task, TaskStatus, TaskPriority, Worker, WorkHistoryEntry, ActivityState, WORKER_COLORS } from '@/lib/types';
import { generateId } from '@/lib/utils';
import { supabase } from '@/lib/supabase/client';
import type { Database, Tables, TablesInsert } from '@/lib/supabase/database.types';

type DbTask = Tables<'tasks'>;
type DbWorker = Tables<'workers'>;
type DbWorkHistory = Tables<'work_history'>;

interface PendingSync {
  id: string;
  table: 'tasks' | 'workers' | 'work_history';
  operation: 'insert' | 'update' | 'delete';
  data: unknown;
  timestamp: string;
}

interface TaskStore {
  // Data
  tasks: Task[];
  workers: Record<string, Worker>;
  workHistory: WorkHistoryEntry[];
  activityState: ActivityState;
  deletedIds: string[];
  archivedTasks: Task[];

  // Auth & Sync state
  userId: string | null;
  isOnline: boolean;
  pendingSync: PendingSync[];
  isSyncing: boolean;
  subscriptions: RealtimeChannel[];

  // Task actions
  addTask: (title: string, description?: string, priority?: TaskPriority, dueDate?: string, status?: TaskStatus) => Promise<void>;
  updateTask: (id: string, updates: Partial<Omit<Task, 'id' | 'createdAt'>>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  archiveTask: (id: string) => Promise<void>;
  restoreTask: (id: string) => Promise<void>;
  permanentlyDeleteTask: (id: string) => Promise<void>;
  loadArchivedTasks: () => Promise<void>;
  moveTask: (id: string, newStatus: TaskStatus) => Promise<void>;
  reorderTasks: (activeId: string, overId: string, overStatus: TaskStatus) => Promise<void>;
  setActivityState: (state: ActivityState) => void;

  // Worker actions
  addWorker: (workerId: string, workerName: string) => Promise<void>;
  removeWorker: (workerId: string) => Promise<void>;
  updateWorkerHeartbeat: (workerId: string, status?: string) => Promise<void>;
  assignWorkerToTask: (workerId: string, taskId: string) => Promise<void>;
  unassignWorkerFromTask: (workerId: string, taskId: string) => Promise<void>;
  markWorkerStale: (workerId: string) => Promise<void>;

  // History actions
  addHistoryEntry: (entry: Omit<WorkHistoryEntry, 'id' | 'timestamp'>) => Promise<void>;

  // Sync actions
  setUserId: (userId: string | null) => void;
  initializeSync: () => Promise<void>;
  subscribeRealtime: () => void;
  unsubscribe: () => void;
  syncPendingChanges: () => Promise<void>;
  setOnlineStatus: (isOnline: boolean) => void;
  loadFromSupabase: () => Promise<void>;
  addToPendingSync: (item: PendingSync) => void;
  mergeLocalTasksToSupabase: (localTasks: Task[]) => Promise<void>;
  clearStore: () => void;
}

// Helper functions
function getNextColor(workers: Record<string, Worker>): string {
  const used = new Set(Object.values(workers).map((w) => w.color));
  return WORKER_COLORS.find((c) => !used.has(c)) || WORKER_COLORS[Object.keys(workers).length % WORKER_COLORS.length];
}

function isOnline(): boolean {
  return typeof navigator !== 'undefined' ? navigator.onLine : true;
}

// Live-update bookkeeping. Module scope (one per tab, never persisted).
// Auth events (token refresh, tab refocus) call setUserId again with the same user;
// re-running setup on an already-joined channel makes Realtime reject it
// ("mismatch between server and client bindings") and the board stops updating.
let syncedUserId: string | null = null;
let syncInFlight: Promise<void> | null = null;
let resubscribeTimer: ReturnType<typeof setTimeout> | null = null;
let resubscribeAttempts = 0;
let lastCatchUp = 0;
let windowListenersAdded = false;

// Reconnect dropped channels with backoff (3s, 6s, 12s ... max 60s), then reload
// the board once to pick up anything missed while disconnected.
function scheduleResubscribe() {
  if (resubscribeTimer) return;
  const delay = Math.min(60_000, 3_000 * 2 ** resubscribeAttempts);
  resubscribeAttempts += 1;
  resubscribeTimer = setTimeout(async () => {
    resubscribeTimer = null;
    const store = useTaskStore.getState();
    if (!store.userId) return;
    try {
      await supabase.realtime.setAuth(); // use the current (refreshed) access token
    } catch (err) {
      console.error('[Realtime] setAuth failed:', err);
    }
    store.subscribeRealtime();
    store.loadFromSupabase();
  }, delay);
}

// When the tab becomes visible again or the network returns: reload once (throttled)
// and reconnect if a channel is no longer joined. Event-driven, no polling.
function catchUpAfterIdle() {
  const store = useTaskStore.getState();
  if (!store.userId || !isOnline()) return;
  const dead = store.subscriptions.length === 0 || store.subscriptions.some((ch) => ch.state !== 'joined');
  if (dead) {
    resubscribeAttempts = 0;
    scheduleResubscribe();
    return;
  }
  if (Date.now() - lastCatchUp < 30_000) return;
  lastCatchUp = Date.now();
  store.loadFromSupabase();
}

// Convert DB types to app types
function dbTaskToTask(dbTask: DbTask): Task {
  return {
    id: dbTask.id,
    title: dbTask.title,
    description: dbTask.description || undefined,
    status: dbTask.status,
    priority: dbTask.priority,
    dueDate: dbTask.due_date || undefined,
    order: dbTask.order,
    createdAt: dbTask.created_at,
    updatedAt: dbTask.updated_at,
    archivedAt: dbTask.archived_at || undefined,
    assignedWorkers: [], // Loaded separately
  };
}

function dbWorkerToWorker(dbWorker: DbWorker): Worker {
  return {
    workerId: dbWorker.worker_id,
    workerName: dbWorker.worker_name,
    color: dbWorker.color,
    taskIds: dbWorker.task_ids || [],
    checkedInAt: dbWorker.checked_in_at,
    lastHeartbeat: dbWorker.last_heartbeat,
    currentStatus: dbWorker.current_status || undefined,
    isStale: dbWorker.is_stale,
  };
}

function dbHistoryToHistory(dbHistory: DbWorkHistory): WorkHistoryEntry {
  return {
    id: dbHistory.id,
    type: dbHistory.type,
    taskId: dbHistory.task_id || '',
    taskTitle: dbHistory.task_title || '',
    workerId: dbHistory.worker_id,
    workerName: dbHistory.worker_name,
    message: dbHistory.message || undefined,
    durationMs: dbHistory.duration_ms || undefined,
    timestamp: dbHistory.created_at,
  };
}

export const useTaskStore = create<TaskStore>()(
  subscribeWithSelector(
    persist(
      (set, get, api) => ({
        // Initial state
        tasks: [],
        workers: {},
        workHistory: [],
        activityState: 'idle' as ActivityState,
        deletedIds: [],
        archivedTasks: [],
        userId: null,
        isOnline: true,
        pendingSync: [],
        isSyncing: false,
        subscriptions: [],

        // Task actions
        addTask: async (title, description, priority = 'none', dueDate, status = 'todo') => {
          const now = new Date().toISOString();
          const { userId, tasks } = get();
          const columnTasks = tasks.filter((t) => t.status === status);
          
          const newTask: Task = {
            id: generateId(),
            title,
            description,
            status,
            priority,
            dueDate,
            order: columnTasks.length,
            createdAt: now,
            updatedAt: now,
            assignedWorkers: [],
          };

          // Optimistic update
          set((state) => ({ tasks: [...state.tasks, newTask] }));

          // Sync to Supabase if online and authenticated
          if (userId && isOnline()) {
            const { error } = await (supabase as any).from('tasks').insert({
              id: newTask.id,
              user_id: userId,
              title: newTask.title,
              description: newTask.description,
              status: newTask.status,
              priority: newTask.priority,
              due_date: newTask.dueDate,
              order: newTask.order,
              created_at: newTask.createdAt,
              updated_at: newTask.updatedAt,
            });

            if (error) {
              console.error('Failed to sync task:', error);
              // Add to pending sync
              get().addToPendingSync({
                id: generateId(),
                table: 'tasks',
                operation: 'insert',
                data: newTask,
                timestamp: now,
              });
            }
          } else {
            // Add to pending sync
            get().addToPendingSync({
              id: generateId(),
              table: 'tasks',
              operation: 'insert',
              data: newTask,
              timestamp: now,
            });
          }
        },

        updateTask: async (id, updates) => {
          const now = new Date().toISOString();
          const { userId } = get();

          // Optimistic update
          set((state) => ({
            tasks: state.tasks.map((t) =>
              t.id === id ? { ...t, ...updates, updatedAt: now } : t
            ),
          }));

          if (userId && isOnline()) {
            const { error } = await (supabase as any).from('tasks').update({
              ...updates,
              updated_at: now,
            }).eq('id', id);

            if (error) {
              console.error('Failed to update task:', error);
              get().addToPendingSync({
                id: generateId(),
                table: 'tasks',
                operation: 'update',
                data: { id, updates, updatedAt: now },
                timestamp: now,
              });
            }
          } else {
            get().addToPendingSync({
              id: generateId(),
              table: 'tasks',
              operation: 'update',
              data: { id, updates, updatedAt: now },
              timestamp: now,
            });
          }
        },

        deleteTask: async (id) => {
          const { userId } = get();

          // Atomic: remove from tasks AND track in deletedIds in a single set()
          set((state) => ({
            tasks: state.tasks.filter((t) => t.id !== id),
            deletedIds: [...state.deletedIds, id],
          }));

          if (userId && isOnline()) {
            try {
              const { error } = await supabase.from('tasks').delete().eq('id', id).eq('user_id', userId);

              if (!error) {
                // Success: clear from deletedIds
                set((state) => ({
                  deletedIds: state.deletedIds.filter((did) => did !== id),
                }));
              } else {
                console.error('Failed to delete task from Supabase:', error);
              }
            } catch (err) {
              console.error('Delete task network error:', err);
            }
          }
        },

        archiveTask: async (id) => {
          const now = new Date().toISOString();
          const { userId } = get();

          // Remove from active tasks
          set((state) => ({
            tasks: state.tasks.filter((t) => t.id !== id),
          }));

          if (userId && isOnline()) {
            const { error } = await (supabase as any).from('tasks').update({
              archived_at: now,
              updated_at: now,
            }).eq('id', id).eq('user_id', userId);

            if (error) {
              console.error('Failed to archive task:', error);
            }
          }
        },

        restoreTask: async (id) => {
          const now = new Date().toISOString();
          const { userId, archivedTasks, tasks } = get();
          const task = archivedTasks.find((t) => t.id === id);
          if (!task) return;

          const columnTasks = tasks.filter((t) => t.status === task.status);
          const restored: Task = { ...task, archivedAt: undefined, order: columnTasks.length, updatedAt: now };

          set((state) => ({
            archivedTasks: state.archivedTasks.filter((t) => t.id !== id),
            tasks: [...state.tasks, restored],
          }));

          if (userId && isOnline()) {
            const { error } = await (supabase as any).from('tasks').update({
              archived_at: null,
              order: restored.order,
              updated_at: now,
            }).eq('id', id).eq('user_id', userId);

            if (error) {
              console.error('Failed to restore task:', error);
            }
          }
        },

        permanentlyDeleteTask: async (id) => {
          const { userId } = get();

          set((state) => ({
            archivedTasks: state.archivedTasks.filter((t) => t.id !== id),
          }));

          if (userId && isOnline()) {
            const { error } = await supabase.from('tasks').delete().eq('id', id).eq('user_id', userId);
            if (error) {
              console.error('Failed to permanently delete task:', error);
            }
          }
        },

        loadArchivedTasks: async () => {
          const { userId } = get();
          if (!userId) return;

          const { data } = await supabase
            .from('tasks')
            .select('*')
            .eq('user_id', userId)
            .not('archived_at', 'is', null)
            .order('archived_at', { ascending: false });

          if (data) {
            set({ archivedTasks: (data as DbTask[]).map(dbTaskToTask) });
          }
        },

        moveTask: async (id, newStatus) => {
          const now = new Date().toISOString();
          const { tasks, userId } = get();
          const task = tasks.find((t) => t.id === id);
          if (!task) return;

          const targetTasks = tasks.filter((t) => t.status === newStatus);

          // Optimistic update
          set((state) => ({
            tasks: state.tasks.map((t) =>
              t.id === id
                ? { ...t, status: newStatus, order: targetTasks.length, updatedAt: now }
                : t
            ),
          }));

          if (userId && isOnline()) {
            const { error } = await (supabase as any).from('tasks').update({
              status: newStatus,
              order: targetTasks.length,
              updated_at: now,
            }).eq('id', id);

            if (error) {
              console.error('Failed to move task:', error);
            }
          }
        },

        reorderTasks: async (activeId, overId, overStatus) => {
          const now = new Date().toISOString();
          const { userId } = get();

          set((state) => {
            const tasks = [...state.tasks];
            const activeTask = tasks.find((t) => t.id === activeId);
            if (!activeTask) return state;

            const oldStatus = activeTask.status;
            activeTask.status = overStatus;
            activeTask.updatedAt = now;

            const columnTasks = tasks
              .filter((t) => t.status === overStatus && t.id !== activeId)
              .sort((a, b) => a.order - b.order);

            const overIndex = overId === activeId
              ? columnTasks.length
              : columnTasks.findIndex((t) => t.id === overId);

            columnTasks.splice(overIndex >= 0 ? overIndex : columnTasks.length, 0, activeTask);
            columnTasks.forEach((t, i) => (t.order = i));

            if (oldStatus !== overStatus) {
              const oldColumnTasks = tasks
                .filter((t) => t.status === oldStatus && t.id !== activeId)
                .sort((a, b) => a.order - b.order);
              oldColumnTasks.forEach((t, i) => (t.order = i));
            }

            return { tasks };
          });

          // Batch update orders in Supabase
          if (userId && isOnline()) {
            const { tasks } = get();
            const statusTasks = tasks.filter((t) => t.status === overStatus);
            
            for (const task of statusTasks) {
              await (supabase as any).from('tasks').update({
                status: task.status,
                order: task.order,
                updated_at: now,
              }).eq('id', task.id);
            }
          }
        },

        setActivityState: (activityState) => set({ activityState }),

        // Worker actions
        addWorker: async (workerId, workerName) => {
          const now = new Date().toISOString();
          const { workers, userId } = get();
          
          const newWorker: Worker = {
            workerId,
            workerName,
            color: getNextColor(workers),
            taskIds: [],
            checkedInAt: now,
            lastHeartbeat: now,
            isStale: false,
          };

          set((state) => ({
            workers: { ...state.workers, [workerId]: newWorker },
            activityState: 'active' as ActivityState,
          }));

          if (userId && isOnline()) {
            const { error } = await (supabase as any).from('workers').insert({
              user_id: userId,
              worker_id: workerId,
              worker_name: workerName,
              color: newWorker.color,
              task_ids: [],
              checked_in_at: now,
              last_heartbeat: now,
              is_stale: false,
            });

            if (error) console.error('Failed to add worker:', error);
          }
        },

        removeWorker: async (workerId) => {
          const { workers, userId } = get();
          const { [workerId]: removed, ...rest } = workers;
          if (!removed) return;

          set((state) => ({
            workers: rest,
            tasks: state.tasks.map((t) => ({
              ...t,
              assignedWorkers: t.assignedWorkers.filter((w) => w.workerId !== workerId),
            })),
            activityState: Object.keys(rest).length > 0 ? state.activityState : 'idle',
          }));

          if (userId && isOnline()) {
            await (supabase as any).from('workers').delete()
              .eq('user_id', userId)
              .eq('worker_id', workerId);
          }
        },

        updateWorkerHeartbeat: async (workerId, status) => {
          const now = new Date().toISOString();
          const { workers, userId } = get();
          const worker = workers[workerId];
          if (!worker) return;

          set((state) => ({
            workers: {
              ...state.workers,
              [workerId]: {
                ...worker,
                lastHeartbeat: now,
                isStale: false,
                ...(status !== undefined && { currentStatus: status }),
              },
            },
            tasks: state.tasks.map((t) => ({
              ...t,
              assignedWorkers: t.assignedWorkers.map((w) =>
                w.workerId === workerId
                  ? { ...w, lastHeartbeat: now, ...(status !== undefined && { status }) }
                  : w
              ),
            })),
          }));

          if (userId && isOnline()) {
            await (supabase as any).from('workers').update({
              last_heartbeat: now,
              is_stale: false,
              ...(status !== undefined && { current_status: status }),
            })
              .eq('user_id', userId)
              .eq('worker_id', workerId);
          }
        },

        assignWorkerToTask: async (workerId, taskId) => {
          const now = new Date().toISOString();
          const { workers, userId } = get();
          const worker = workers[workerId];
          if (!worker) return;

          set((state) => ({
            workers: {
              ...state.workers,
              [workerId]: {
                ...worker,
                taskIds: [...new Set([...worker.taskIds, taskId])],
              },
            },
            tasks: state.tasks.map((t) => {
              if (t.id !== taskId) return t;
              if (t.assignedWorkers.some((w) => w.workerId === workerId)) return t;
              return {
                ...t,
                assignedWorkers: [
                  ...t.assignedWorkers,
                  { workerId, workerName: worker.workerName, checkedInAt: now, lastHeartbeat: now },
                ],
              };
            }),
          }));

          if (userId && isOnline()) {
            // Get the worker's DB id
            const { data: workerData } = await (supabase as any).from('workers')
              .select('id')
              .eq('user_id', userId)
              .eq('worker_id', workerId)
              .single() as { data: { id: string } | null };

            if (workerData) {
              await (supabase as any).from('task_workers').insert({
                user_id: userId,
                task_id: taskId,
                worker_id: workerData.id,
                checked_in_at: now,
                last_heartbeat: now,
              });
            }
          }
        },

        unassignWorkerFromTask: async (workerId, taskId) => {
          const { workers, userId } = get();
          const worker = workers[workerId];
          if (!worker) return;

          set((state) => ({
            workers: {
              ...state.workers,
              [workerId]: {
                ...worker,
                taskIds: worker.taskIds.filter((id) => id !== taskId),
              },
            },
            tasks: state.tasks.map((t) => {
              if (t.id !== taskId) return t;
              return {
                ...t,
                assignedWorkers: t.assignedWorkers.filter((w) => w.workerId !== workerId),
              };
            }),
          }));

          if (userId && isOnline()) {
            const { data: workerData } = await (supabase as any).from('workers')
              .select('id')
              .eq('user_id', userId)
              .eq('worker_id', workerId)
              .single() as { data: { id: string } | null };

            if (workerData) {
              await (supabase as any).from('task_workers')
                .delete()
                .eq('task_id', taskId)
                .eq('worker_id', workerData.id);
            }
          }
        },

        markWorkerStale: async (workerId) => {
          const { workers, userId } = get();
          const worker = workers[workerId];
          if (!worker) return;

          set((state) => ({
            workers: {
              ...state.workers,
              [workerId]: { ...worker, isStale: true },
            },
            activityState: 'warning' as ActivityState,
          }));

          if (userId && isOnline()) {
            await (supabase as any).from('workers').update({ is_stale: true })
              .eq('user_id', userId)
              .eq('worker_id', workerId);
          }
        },

        // History actions
        addHistoryEntry: async (entry) => {
          const now = new Date().toISOString();
          const { userId } = get();

          const newEntry: WorkHistoryEntry = {
            ...entry,
            id: generateId(),
            timestamp: now,
          };

          set((state) => ({
            workHistory: [...state.workHistory, newEntry],
          }));

          if (userId && isOnline()) {
            const historyData: TablesInsert<'work_history'> = {
              user_id: userId,
              type: entry.type,
              task_id: entry.taskId,
              task_title: entry.taskTitle,
              worker_id: entry.workerId,
              worker_name: entry.workerName,
              message: entry.message,
              duration_ms: entry.durationMs,
              created_at: now,
            };
            const { error } = await (supabase as any).from('work_history').insert(historyData);

            if (error) console.error('Failed to add history entry:', error);
          }
        },

        // Sync actions
        setUserId: (userId) => {
          // Same user again (token refresh, tab refocus): keep the live channels as they are
          if (userId && userId === get().userId && userId === syncedUserId) return;
          set({ userId });
          if (userId) {
            get().initializeSync();
          } else {
            syncedUserId = null;
            get().unsubscribe();
          }
        },

        addToPendingSync: (item: PendingSync) => {
          set((state) => ({
            pendingSync: [...state.pendingSync, item],
          }));
        },

        initializeSync: async () => {
          const { userId } = get();
          if (!userId) return;
          // Only one setup per user at a time
          if (syncInFlight && syncedUserId === userId) return syncInFlight;
          syncedUserId = userId;
          syncInFlight = (async () => {
          const { tasks: localTasks, pendingSync, deletedIds } = get();

          // Reset activity state on fresh login
          set({ activityState: 'idle' as ActivityState });

          // Process deletedIds first: delete from Supabase any tasks that were
          // deleted locally but the Supabase delete may not have completed
          if (deletedIds.length > 0 && isOnline()) {
            for (const id of deletedIds) {
              try {
                await supabase.from('tasks').delete().eq('id', id).eq('user_id', userId);
              } catch (err) {
                console.error('Failed to process deleted ID:', id, err);
              }
            }
            // Clear deletedIds after processing
            set({ deletedIds: [] });
          }

          // Only merge local tasks if there are no pending deletes
          const hasPendingDeletes = pendingSync.some(p => p.table === 'tasks' && p.operation === 'delete');
          if (localTasks.length > 0 && isOnline() && !hasPendingDeletes) {
            await get().mergeLocalTasksToSupabase(localTasks);
          }

          // Sync any pending changes first (including deletes)
          await get().syncPendingChanges();

          // Then load from Supabase (this will be the source of truth)
          await get().loadFromSupabase();

          get().subscribeRealtime();

          // Window listeners are added once per tab, not on every sync
          if (!windowListenersAdded) {
            windowListenersAdded = true;
            window.addEventListener('online', () => {
              set({ isOnline: true });
              get().syncPendingChanges();
              catchUpAfterIdle();
            });
            window.addEventListener('offline', () => set({ isOnline: false }));
            document.addEventListener('visibilitychange', () => {
              if (document.visibilityState === 'visible') catchUpAfterIdle();
            });
          }
          })().finally(() => {
            syncInFlight = null;
          });
          return syncInFlight;
        },

        subscribeRealtime: () => {
          const { userId } = get();
          if (!userId) return;

          // Remove old channels first so the same channel names can be joined fresh
          get().unsubscribe();

          const onStatus = (name: string) => (status: string, err?: Error) => {
            console.log(`[Realtime] ${name} channel status:`, status, err ? `Error: ${err.message}` : '');
            if (status === 'SUBSCRIBED') resubscribeAttempts = 0;
            if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') scheduleResubscribe();
          };

          console.log('[Realtime] Setting up subscriptions for user:', userId);

          const tasksChannel = supabase
            .channel(`tasks-${userId}`)
            .on('postgres_changes',
              { event: '*', schema: 'public', table: 'tasks', filter: `user_id=eq.${userId}` },
              (payload) => {
                console.log('[Realtime] Tasks change received:', payload.eventType, payload);
                if (payload.eventType === 'INSERT') {
                  const task = dbTaskToTask(payload.new as DbTask);
                  // Skip archived tasks
                  if (task.archivedAt) return;
                  set((state) => ({
                    tasks: [...state.tasks.filter(t => t.id !== payload.new.id), task],
                  }));
                } else if (payload.eventType === 'UPDATE') {
                  const task = dbTaskToTask(payload.new as DbTask);
                  if (task.archivedAt) {
                    // Task was archived - remove from active tasks
                    set((state) => ({
                      tasks: state.tasks.filter((t) => t.id !== task.id),
                    }));
                  } else {
                    // Task was restored or updated normally
                    set((state) => {
                      const exists = state.tasks.some((t) => t.id === task.id);
                      if (exists) {
                        return { tasks: state.tasks.map((t) => t.id === task.id ? task : t) };
                      }
                      return { tasks: [...state.tasks, task] };
                    });
                  }
                } else if (payload.eventType === 'DELETE') {
                  set((state) => ({
                    tasks: state.tasks.filter((t) => t.id !== payload.old.id),
                  }));
                }
              }
            )
            .subscribe(onStatus('Tasks'));

          const workersChannel = supabase
            .channel(`workers-${userId}`)
            .on('postgres_changes',
              { event: '*', schema: 'public', table: 'workers', filter: `user_id=eq.${userId}` },
              (payload) => {
                console.log('[Realtime] Workers change received:', payload.eventType, payload);
                if (payload.eventType === 'INSERT') {
                  const worker = dbWorkerToWorker(payload.new as DbWorker);
                  set((state) => ({
                    workers: { ...state.workers, [worker.workerId]: worker },
                    activityState: worker.isStale ? 'warning' : 'active',
                  }));
                } else if (payload.eventType === 'UPDATE') {
                  const worker = dbWorkerToWorker(payload.new as DbWorker);
                  set((state) => {
                    const newWorkers = { ...state.workers, [worker.workerId]: worker };
                    // Check if any worker is stale
                    const hasStale = Object.values(newWorkers).some(w => w.isStale);
                    return {
                      workers: newWorkers,
                      activityState: hasStale ? 'warning' : 'active',
                    };
                  });
                } else if (payload.eventType === 'DELETE') {
                  const worker = payload.old as DbWorker;
                  set((state) => {
                    const { [worker.worker_id]: _, ...rest } = state.workers;
                    // If no workers left, set to idle
                    const newActivityState = Object.keys(rest).length === 0 ? 'idle' : state.activityState;
                    return { workers: rest, activityState: newActivityState as ActivityState };
                  });
                }
              }
            )
            .subscribe(onStatus('Workers'));

          const historyChannel = supabase
            .channel(`work_history-${userId}`)
            .on('postgres_changes',
              { event: 'INSERT', schema: 'public', table: 'work_history', filter: `user_id=eq.${userId}` },
              (payload) => {
                console.log('[Realtime] History change received:', payload);
                const entry = dbHistoryToHistory(payload.new as DbWorkHistory);
                set((state) => {
                  // Update activity state based on history event type
                  let newActivityState = state.activityState;
                  if (entry.type === 'complete') {
                    newActivityState = 'success';
                  } else if (entry.type === 'abandon') {
                    newActivityState = 'error';
                  }
                  return {
                    workHistory: [...state.workHistory, entry],
                    activityState: newActivityState,
                  };
                });
              }
            )
            .subscribe(onStatus('History'));

          set({ subscriptions: [tasksChannel, workersChannel, historyChannel] });
        },

        unsubscribe: () => {
          const { subscriptions } = get();
          // removeChannel also drops it from the client, so a later channel with the same name starts clean
          subscriptions.forEach((sub) => {
            supabase.removeChannel(sub);
          });
          set({ subscriptions: [] });
        },

        syncPendingChanges: async () => {
          const { pendingSync, userId } = get();
          if (pendingSync.length === 0 || !userId || !isOnline()) return;

          set({ isSyncing: true });

          for (const item of pendingSync) {
            try {
              if (item.table === 'tasks') {
                if (item.operation === 'insert') {
                  const task = item.data as Task;
                  const taskData: TablesInsert<'tasks'> = {
                    id: task.id,
                    user_id: userId,
                    title: task.title,
                    description: task.description,
                    status: task.status,
                    priority: task.priority,
                    due_date: task.dueDate,
                    order: task.order,
                    created_at: task.createdAt,
                    updated_at: task.updatedAt,
                  };
                  await (supabase as any).from('tasks').insert(taskData);
                } else if (item.operation === 'update') {
                  const { id, updates, updatedAt } = item.data as { id: string; updates: Partial<Task>; updatedAt: string };
                  await (supabase as any).from('tasks').update({ ...updates, updated_at: updatedAt }).eq('id', id);
                } else if (item.operation === 'delete') {
                  const { id } = item.data as { id: string };
                  await supabase.from('tasks').delete().eq('id', id);
                  // Also ensure deleted task is removed from local state
                  set((state) => ({
                    tasks: state.tasks.filter((t) => t.id !== id),
                  }));
                }
              }

              // Remove from pending
              set((state) => ({
                pendingSync: state.pendingSync.filter((p) => p.id !== item.id),
              }));
            } catch (error) {
              console.error('Failed to sync item:', item, error);
            }
          }

          set({ isSyncing: false });
        },

        setOnlineStatus: (isOnline) => set({ isOnline }),

        mergeLocalTasksToSupabase: async (localTasks: Task[]) => {
          const { userId, deletedIds } = get();
          if (!userId || localTasks.length === 0) return;

          try {
            // Get existing task IDs from Supabase
            const { data: existingTasks } = await supabase
              .from('tasks')
              .select('id')
              .eq('user_id', userId) as { data: { id: string }[] | null };

            const existingIds = new Set(existingTasks?.map(t => t.id) || []);
            const deletedSet = new Set(deletedIds);

            // Filter out tasks that already exist in Supabase or were deleted locally
            const tasksToUpload = localTasks.filter(t => !existingIds.has(t.id) && !deletedSet.has(t.id));

            if (tasksToUpload.length === 0) {
              return; // All tasks already exist
            }

            // Upload new tasks to Supabase
            const taskDataArray = tasksToUpload.map(task => ({
              id: task.id,
              user_id: userId,
              title: task.title,
              description: task.description || null,
              status: task.status,
              priority: task.priority,
              due_date: task.dueDate || null,
              order: task.order,
              created_at: task.createdAt,
              updated_at: task.updatedAt,
            }));

            // Note: as any cast needed until Supabase types are regenerated
            const { error } = await (supabase as any)
              .from('tasks')
              .insert(taskDataArray);

            if (error) {
              console.error('Failed to merge local tasks to Supabase:', error);
            }
          } catch (error) {
            console.error('Error merging local tasks:', error);
          }
        },

        clearStore: () => {
          set({
            tasks: [],
            workers: {},
            workHistory: [],
            activityState: 'idle' as ActivityState,
            deletedIds: [],
            archivedTasks: [],
            pendingSync: [],
            userId: null,
          });
        },

        loadFromSupabase: async () => {
          const { userId } = get();
          if (!userId) return;

          // Load active (non-archived) tasks
          const { data: tasksData } = await supabase
            .from('tasks')
            .select('*')
            .eq('user_id', userId)
            .is('archived_at', null)
            .order('order', { ascending: true });

          if (tasksData) {
            const tasks = tasksData.map(dbTaskToTask);
            set({ tasks });
          }

          // Load workers
          const { data: workersData } = await supabase
            .from('workers')
            .select('*')
            .eq('user_id', userId);

          if (workersData) {
            const workers: Record<string, Worker> = {};
            (workersData as DbWorker[]).forEach((w) => {
              workers[w.worker_id] = dbWorkerToWorker(w);
            });
            set({ workers });
          }

          // Load work history (last 100 entries)
          const { data: historyData } = await supabase
            .from('work_history')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .limit(100);

          if (historyData) {
            set({ workHistory: historyData.map(dbHistoryToHistory) });
          }
        },
      }),
      {
        name: 'winton-clawd-tasks',
        partialize: (state) => ({
          tasks: state.tasks,
          workers: state.workers,
          workHistory: state.workHistory,
          activityState: state.activityState,
          pendingSync: state.pendingSync,
          deletedIds: state.deletedIds,
        }),
      }
    )
  )
);

// Listen for online/offline events
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    useTaskStore.getState().setOnlineStatus(true);
    useTaskStore.getState().syncPendingChanges();
  });
  window.addEventListener('offline', () => {
    useTaskStore.getState().setOnlineStatus(false);
  });
}
