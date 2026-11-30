## MODIFIED Requirements

### Requirement: Activity indicator placement
The system SHALL display an animated activity indicator in the top-left corner of the application.

#### Scenario: Indicator always visible
- **WHEN** the application is open
- **THEN** the activity indicator is visible in the top-left corner of the header

### Requirement: Multi-state animation
The system SHALL display distinct animations for different work states.

#### Scenario: Idle state (no workers)
- **WHEN** no workers are actively checked in
- **THEN** the indicator displays as a static gray icon (not animating)

#### Scenario: Active state (workers working)
- **WHEN** one or more workers are checked in and sending heartbeats
- **THEN** the indicator animates with a spinning gear AND shows worker count badge (e.g., "2")

#### Scenario: Success state (task completed)
- **WHEN** a task is just completed
- **THEN** the indicator briefly flashes green/checkmark animation for 2 seconds

#### Scenario: Warning state (stale detected)
- **WHEN** any worker is stale (no heartbeat >30 min)
- **THEN** the indicator shows yellow/orange warning color while still animating

#### Scenario: Error state (task failed)
- **WHEN** a task is marked as failed/abandoned
- **THEN** the indicator briefly flashes red for 2 seconds

### Requirement: Clickable to expand details
The system SHALL make the activity indicator clickable to show worker details.

#### Scenario: Click to expand panel
- **WHEN** user clicks the activity indicator
- **THEN** a dropdown panel expands showing all active workers and their tasks

#### Scenario: Click outside to collapse
- **WHEN** panel is expanded AND user clicks outside
- **THEN** the panel collapses
