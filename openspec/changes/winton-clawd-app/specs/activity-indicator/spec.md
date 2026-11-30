## ADDED Requirements

### Requirement: Activity indicator placement
The system SHALL display an animated activity indicator in the top-left corner of the application.

#### Scenario: Indicator always visible
- **WHEN** the application is open
- **THEN** the activity indicator is visible in the top-left corner of the header

### Requirement: Animated state when active
The system SHALL animate the indicator when the system is performing an operation.

#### Scenario: Show active animation
- **WHEN** the system is saving data, loading, or performing any async operation
- **THEN** the indicator animates (spinning, pulsing, or similar motion)

#### Scenario: Stop animation when idle
- **WHEN** all operations complete
- **THEN** the indicator returns to a static/idle state

### Requirement: Idle state display
The system SHALL display a static icon when the system is idle.

#### Scenario: Default idle appearance
- **WHEN** no operations are in progress
- **THEN** the indicator displays as a static icon (not animating)

### Requirement: Clawdbot integration ready
The system SHALL support future integration with Clawdbot status updates.

#### Scenario: API trigger for activity
- **WHEN** an external API call sets activity state to "active"
- **THEN** the indicator animates until state is set to "idle"
