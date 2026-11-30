## ADDED Requirements

### Requirement: History log component
The system SHALL provide a history log view accessible from the UI.

#### Scenario: View history from menu
- **WHEN** user clicks "History" or "Activity Log" in navigation
- **THEN** a panel/page shows chronological list of work events

#### Scenario: History entry contents
- **WHEN** viewing a history entry
- **THEN** it shows: timestamp, event type (check-in/heartbeat/complete/abandon), worker name, task title, message/summary

### Requirement: Log check-in events
The system SHALL record when a worker checks in to a task.

#### Scenario: Check-in logged
- **WHEN** POST `/api/tasks/checkin` succeeds
- **THEN** history entry created: `{ type: "checkin", taskId, taskTitle, workerId, workerName, timestamp }`

### Requirement: Log completion events
The system SHALL record when a worker completes a task.

#### Scenario: Completion logged
- **WHEN** POST `/api/tasks/complete` succeeds
- **THEN** history entry created: `{ type: "complete", taskId, taskTitle, workerId, workerName, timestamp, duration, summary }`

#### Scenario: Duration calculated
- **WHEN** a task is completed
- **THEN** duration is calculated from check-in time to completion time

### Requirement: Log abandon events
The system SHALL record when a worker abandons a task.

#### Scenario: Abandon logged
- **WHEN** POST `/api/tasks/abandon` succeeds
- **THEN** history entry created: `{ type: "abandon", taskId, taskTitle, workerId, workerName, timestamp, reason }`

### Requirement: Log stale timeout events
The system SHALL record when a task is marked stale due to heartbeat timeout.

#### Scenario: Stale timeout logged
- **WHEN** heartbeat monitor detects stale task (>30 min no heartbeat)
- **THEN** history entry created: `{ type: "stale", taskId, taskTitle, workerId, workerName, timestamp, lastHeartbeat }`

### Requirement: Filter history
The system SHALL allow filtering history by event type, worker, or task.

#### Scenario: Filter by worker
- **WHEN** user filters history by worker "Jason"
- **THEN** only events involving Jason are displayed

#### Scenario: Filter by task
- **WHEN** user clicks "View History" on a task card
- **THEN** history panel opens filtered to that specific task
