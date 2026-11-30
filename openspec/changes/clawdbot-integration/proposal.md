## Why

WintonClawd needs real-time visibility into what Clawdbot (and sub-agents like Claude Code) are working on. Currently the activity indicator is a placeholder. This feature adds a full check-in/check-out system where agents can claim tasks, show progress, and the UI reflects the live status of all active work.

## What Changes

- Add REST API endpoints for task check-in, heartbeat, and completion
- Upgrade activity indicator to show multiple concurrent workers
- Display which specific task(s) are being worked on
- Add work session history log
- Implement 30-minute heartbeat monitoring with stale detection
- Support multi-agent workflows (Clawdbot + Claude Code sub-agents)

## Capabilities

### New Capabilities
- `task-api`: REST API endpoints for check-in, heartbeat, complete, and status queries
- `worker-tracking`: Track active workers, their assigned tasks, and session duration
- `activity-dashboard`: Enhanced activity indicator showing all active workers and their tasks
- `work-history`: Log of all check-ins, heartbeats, completions with timestamps
- `heartbeat-monitor`: Background monitoring that detects stale/stuck tasks (no heartbeat >30 min)

### Modified Capabilities
- `activity-indicator`: Upgrade from simple idle/active to multi-worker display with task details
- `task-management`: Add worker assignment field and status transitions via API

## Impact

- **New API Routes**: `/api/tasks/checkin`, `/api/tasks/heartbeat`, `/api/tasks/complete`, `/api/tasks/status`
- **State Changes**: Add `workers`, `workHistory` to Zustand store
- **UI Changes**: Enhanced ActivityIcon component, new WorkerPanel, HistoryLog components
- **Storage**: Work history persisted to localStorage (or future backend)
- **Integration**: Clawdbot/Claude Code will call these APIs to manage task lifecycle
