/**
 * Clawdbot Integration Client
 *
 * Helper functions for agents (Clawdbot, Claude Code, sub-agents) to interact
 * with the WintonClawd task API.
 *
 * Usage:
 *   import { checkin, heartbeat, complete, abandon, getStatus } from '@/lib/clawdbot-client';
 *
 *   await checkin('clawdbot-main', 'Jason', 'task-id-123');
 *   await heartbeat('clawdbot-main', 'Running tests...');
 *   await complete('clawdbot-main', 'task-id-123', 'All tests passed');
 *
 * Example curl commands:
 *
 *   # Check in to a task
 *   curl -X POST http://localhost:3000/api/tasks/checkin \
 *     -H 'Content-Type: application/json' \
 *     -d '{"workerId":"clawdbot-main","workerName":"Jason","taskId":"<TASK_ID>"}'
 *
 *   # Send heartbeat
 *   curl -X POST http://localhost:3000/api/tasks/heartbeat \
 *     -H 'Content-Type: application/json' \
 *     -d '{"workerId":"clawdbot-main","status":"Running tests..."}'
 *
 *   # Complete a task
 *   curl -X POST http://localhost:3000/api/tasks/complete \
 *     -H 'Content-Type: application/json' \
 *     -d '{"workerId":"clawdbot-main","taskId":"<TASK_ID>","message":"Done"}'
 *
 *   # Abandon a task
 *   curl -X POST http://localhost:3000/api/tasks/abandon \
 *     -H 'Content-Type: application/json' \
 *     -d '{"workerId":"clawdbot-main","taskId":"<TASK_ID>"}'
 *
 *   # Get status
 *   curl http://localhost:3000/api/tasks/status
 */

const BASE_URL = typeof window !== 'undefined'
  ? window.location.origin
  : 'http://localhost:3000';

async function post(path: string, body: Record<string, unknown>) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json();
}

export async function checkin(workerId: string, workerName: string, taskId: string, message?: string) {
  return post('/api/tasks/checkin', { workerId, workerName, taskId, message });
}

export async function heartbeat(workerId: string, status?: string, message?: string) {
  return post('/api/tasks/heartbeat', { workerId, status, message });
}

export async function complete(workerId: string, taskId: string, message?: string) {
  return post('/api/tasks/complete', { workerId, taskId, message });
}

export async function abandon(workerId: string, taskId?: string, message?: string) {
  return post('/api/tasks/abandon', { workerId, taskId, message });
}

export async function getStatus() {
  const res = await fetch(`${BASE_URL}/api/tasks/status`);
  return res.json();
}
