import { useTaskStore } from '@/stores/taskStore';
import { STALE_THRESHOLD_MS, AUTO_ABANDON_THRESHOLD_MS } from '@/lib/types';

export function checkStaleWorkers() {
  const state = useTaskStore.getState();
  const now = Date.now();

  Object.values(state.workers).forEach((worker) => {
    const elapsed = now - new Date(worker.lastHeartbeat).getTime();

    if (elapsed >= AUTO_ABANDON_THRESHOLD_MS) {
      // Auto-abandon after 2 hours
      worker.taskIds.forEach((taskId) => {
        const task = state.tasks.find((t) => t.id === taskId);
        state.addHistoryEntry({
          type: 'abandon',
          taskId,
          taskTitle: task?.title || 'Unknown',
          workerId: worker.workerId,
          workerName: worker.workerName,
          message: 'Auto-abandoned: no heartbeat for 2 hours',
          durationMs: now - new Date(worker.checkedInAt).getTime(),
        });
        state.unassignWorkerFromTask(worker.workerId, taskId);
      });
      state.removeWorker(worker.workerId);
    } else if (elapsed >= STALE_THRESHOLD_MS && !worker.isStale) {
      state.markWorkerStale(worker.workerId);
      state.addHistoryEntry({
        type: 'stale',
        taskId: worker.taskIds[0] || '',
        taskTitle: state.tasks.find((t) => t.id === worker.taskIds[0])?.title || 'Unknown',
        workerId: worker.workerId,
        workerName: worker.workerName,
        message: 'Worker marked stale: no heartbeat for 30 minutes',
      });
    }
  });
}

let intervalId: ReturnType<typeof setInterval> | null = null;

export function startHeartbeatMonitor() {
  if (intervalId) return;
  intervalId = setInterval(checkStaleWorkers, 5 * 60 * 1000); // 5 minutes
}

export function stopHeartbeatMonitor() {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
}
