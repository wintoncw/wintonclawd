## ADDED Requirements

### Requirement: Check-in endpoint
The system SHALL provide a POST `/api/tasks/checkin` endpoint to claim a task.

#### Scenario: Successful check-in
- **WHEN** POST `/api/tasks/checkin` with `{ taskId, workerId, workerName }`
- **THEN** the task status changes to "in-progress" AND worker is recorded AND response returns `{ success: true, task, worker }`

#### Scenario: Check-in already claimed task
- **WHEN** POST `/api/tasks/checkin` for a task already in-progress by another worker
- **THEN** response returns `{ success: false, error: "Task already claimed", currentWorker }`

#### Scenario: Check-in non-existent task
- **WHEN** POST `/api/tasks/checkin` with invalid taskId
- **THEN** response returns `{ success: false, error: "Task not found" }` with status 404

### Requirement: Heartbeat endpoint
The system SHALL provide a POST `/api/tasks/heartbeat` endpoint to signal active work.

#### Scenario: Successful heartbeat
- **WHEN** POST `/api/tasks/heartbeat` with `{ taskId, workerId, message? }`
- **THEN** the worker's lastHeartbeat timestamp updates AND response returns `{ success: true, task }`

#### Scenario: Heartbeat with status message
- **WHEN** POST `/api/tasks/heartbeat` with `{ taskId, workerId, message: "Running tests..." }`
- **THEN** the worker's currentStatus updates to the message AND it displays in UI

#### Scenario: Heartbeat from wrong worker
- **WHEN** POST `/api/tasks/heartbeat` from a workerId that doesn't own the task
- **THEN** response returns `{ success: false, error: "Worker does not own this task" }`

### Requirement: Complete endpoint
The system SHALL provide a POST `/api/tasks/complete` endpoint to finish a task.

#### Scenario: Successful completion
- **WHEN** POST `/api/tasks/complete` with `{ taskId, workerId, summary? }`
- **THEN** the task status changes to "done" AND worker is cleared AND work history entry is created AND response returns `{ success: true, task }`

#### Scenario: Complete with summary
- **WHEN** POST `/api/tasks/complete` with `{ taskId, workerId, summary: "Fixed bug in auth" }`
- **THEN** the summary is recorded in work history

### Requirement: Abandon endpoint
The system SHALL provide a POST `/api/tasks/abandon` endpoint to release a task without completing.

#### Scenario: Abandon task
- **WHEN** POST `/api/tasks/abandon` with `{ taskId, workerId, reason? }`
- **THEN** the task status reverts to "todo" AND worker is cleared AND work history entry is created with abandon status

### Requirement: Status endpoint
The system SHALL provide a GET `/api/tasks/status` endpoint to query current work state.

#### Scenario: Get all active workers
- **WHEN** GET `/api/tasks/status`
- **THEN** response returns `{ workers: [...], activeTasks: [...], staleCount }`

#### Scenario: Get specific task status
- **WHEN** GET `/api/tasks/status?taskId=xxx`
- **THEN** response returns `{ task, worker?, isStale }`
