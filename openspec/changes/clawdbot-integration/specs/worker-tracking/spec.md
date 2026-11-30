## ADDED Requirements

### Requirement: Worker registration
The system SHALL track workers by unique workerId and human-readable workerName.

#### Scenario: New worker checks in
- **WHEN** a new workerId checks in for the first time
- **THEN** a worker record is created with `{ workerId, workerName, checkedInAt, lastHeartbeat, currentTaskId, currentStatus }`

#### Scenario: Existing worker checks in
- **WHEN** a known workerId checks in to a new task
- **THEN** the existing worker record updates with new task assignment

### Requirement: Multi-task worker support
The system SHALL allow a single worker to work on multiple tasks simultaneously.

#### Scenario: Worker claims second task
- **WHEN** a worker already working on Task A checks in to Task B
- **THEN** both tasks show the worker as assigned AND worker record shows multiple active tasks

#### Scenario: Worker completes one of multiple tasks
- **WHEN** a worker completes Task A while still working on Task B
- **THEN** Task A moves to done AND Task B remains in-progress with the worker

### Requirement: Worker identification
The system SHALL support different worker types with appropriate names.

#### Scenario: Clawdbot main agent
- **WHEN** workerId is "clawdbot-main" with workerName "Jason"
- **THEN** UI displays "Jason" as the worker name

#### Scenario: Claude Code sub-agent
- **WHEN** workerId is "claude-code-session-xyz" with workerName "Claude Code (winton-clawd)"
- **THEN** UI displays the full workerName to distinguish sessions

### Requirement: Worker status message
The system SHALL display the current status message from each worker.

#### Scenario: Worker sends status update
- **WHEN** worker sends heartbeat with message "Building components..."
- **THEN** UI shows "Building components..." next to the worker/task
