## ADDED Requirements

### Requirement: Background heartbeat monitoring
The system SHALL run a background process that monitors worker heartbeats.

#### Scenario: Monitor runs periodically
- **WHEN** app is running
- **THEN** heartbeat monitor checks all active workers every 5 minutes

#### Scenario: Detect stale worker
- **WHEN** a worker's lastHeartbeat is older than 30 minutes
- **THEN** the worker is marked as "stale" AND UI reflects stale state

### Requirement: Stale threshold configuration
The system SHALL use a configurable stale threshold (default 30 minutes).

#### Scenario: Custom threshold
- **WHEN** STALE_THRESHOLD_MINUTES is set to 15
- **THEN** workers are marked stale after 15 minutes without heartbeat

### Requirement: Stale task visual indication
The system SHALL visually indicate stale tasks on the board.

#### Scenario: Stale task card styling
- **WHEN** a task's worker is stale
- **THEN** the task card shows a warning indicator (yellow border, "Stale" badge)

#### Scenario: Stale in activity panel
- **WHEN** activity panel shows a stale worker
- **THEN** worker entry shows warning icon and "No heartbeat for X min"

### Requirement: Optional auto-abandon stale tasks
The system SHALL optionally auto-abandon tasks that exceed a maximum stale time.

#### Scenario: Auto-abandon after 2 hours
- **WHEN** a task has been stale for >2 hours AND auto-abandon is enabled
- **THEN** the task is automatically abandoned (moved back to todo) AND history entry is created

#### Scenario: Auto-abandon disabled
- **WHEN** auto-abandon is disabled
- **THEN** stale tasks remain in-progress with warning but are not moved

### Requirement: Proactive status check by Clawdbot
The system SHALL support Clawdbot proactively querying work status.

#### Scenario: Clawdbot checks status via API
- **WHEN** Clawdbot calls GET `/api/tasks/status`
- **THEN** receives list of all active tasks, workers, and stale indicators

#### Scenario: Clawdbot heartbeat cron job
- **WHEN** Clawdbot's 30-min heartbeat cron runs
- **THEN** Clawdbot calls `/api/tasks/status`, reviews active work, sends heartbeats for owned tasks, and reports status to user
