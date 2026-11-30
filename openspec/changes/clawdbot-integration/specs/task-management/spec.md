## MODIFIED Requirements

### Requirement: Task worker assignment field
The system SHALL track which worker is assigned to each task.

#### Scenario: Task with assigned worker
- **WHEN** a worker checks in to a task
- **THEN** the task record includes `assignedWorkers: [{ workerId, workerName, checkedInAt, lastHeartbeat, status }]`

#### Scenario: Task without worker
- **WHEN** a task is in "todo" or "done" status
- **THEN** the task record has `assignedWorkers: []`

### Requirement: API-driven status transitions
The system SHALL support task status changes via API calls.

#### Scenario: Check-in moves to in-progress
- **WHEN** POST `/api/tasks/checkin` for a "todo" task
- **THEN** task status changes to "in-progress"

#### Scenario: Complete moves to done
- **WHEN** POST `/api/tasks/complete` for an "in-progress" task
- **THEN** task status changes to "done"

#### Scenario: Abandon moves to todo
- **WHEN** POST `/api/tasks/abandon` for an "in-progress" task
- **THEN** task status changes to "todo"

### Requirement: Task card worker display
The system SHALL display worker information on task cards.

#### Scenario: Show worker on in-progress task
- **WHEN** a task card is displayed with an assigned worker
- **THEN** the card shows worker name and "working" indicator

#### Scenario: Show multiple workers
- **WHEN** a task has multiple workers (collaborative)
- **THEN** the card shows all worker names or avatars

#### Scenario: Show worker status message
- **WHEN** a worker has a current status message
- **THEN** the task card shows the status (e.g., "Running tests...")

### Requirement: Manual override
The system SHALL allow manual task moves to override API state.

#### Scenario: User drags task to done
- **WHEN** user manually drags an in-progress task to done column
- **THEN** the task moves to done AND any workers are automatically cleared AND history entry created
