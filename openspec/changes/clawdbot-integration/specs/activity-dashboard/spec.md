## ADDED Requirements

### Requirement: Activity panel in header
The system SHALL display an expandable activity panel showing all active workers.

#### Scenario: Click activity icon to expand
- **WHEN** user clicks the activity indicator icon
- **THEN** a dropdown/panel expands showing list of active workers and their tasks

#### Scenario: Panel shows worker details
- **WHEN** activity panel is open with active workers
- **THEN** each worker entry shows: worker name, task title, duration, current status message

### Requirement: Visual indicator per state
The system SHALL show distinct visual states for the activity indicator.

#### Scenario: No active workers (idle)
- **WHEN** no workers are checked in
- **THEN** activity icon shows static/idle state (gray, not animating)

#### Scenario: Workers active (working)
- **WHEN** one or more workers are checked in and not stale
- **THEN** activity icon animates (spinning gear) with worker count badge

#### Scenario: Task just completed (success)
- **WHEN** a task is completed
- **THEN** activity icon flashes green briefly (success animation) before returning to current state

#### Scenario: Stale worker detected (warning)
- **WHEN** a worker has not sent heartbeat in >30 minutes
- **THEN** activity icon shows warning state (yellow/orange) with stale indicator

### Requirement: Task highlight on board
The system SHALL visually highlight tasks that are currently being worked on.

#### Scenario: Active task card styling
- **WHEN** a task is checked-in by a worker
- **THEN** the task card on the Kanban board shows a "working" indicator (pulsing border, worker avatar, or similar)

#### Scenario: Show worker name on card
- **WHEN** a task has an active worker
- **THEN** the task card displays the worker name (e.g., "Jason is working on this")
