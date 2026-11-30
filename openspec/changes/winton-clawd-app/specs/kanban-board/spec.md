## ADDED Requirements

### Requirement: Board displays three columns
The system SHALL display a Kanban board with exactly three columns: "Todo", "In Progress", and "Done".

#### Scenario: Initial board load
- **WHEN** user opens the application
- **THEN** the board displays three columns labeled "Todo", "In Progress", and "Done" from left to right

### Requirement: Tasks display as cards in columns
The system SHALL display each task as a card within its assigned column.

#### Scenario: Task appears in correct column
- **WHEN** a task has status "todo"
- **THEN** the task card appears in the "Todo" column

#### Scenario: Task card shows essential info
- **WHEN** a task card is displayed
- **THEN** the card shows the task title, priority indicator, and due date (if set)

### Requirement: Drag and drop between columns
The system SHALL allow users to drag task cards between columns to change their status.

#### Scenario: Drag task to new column
- **WHEN** user drags a task card from "Todo" column to "In Progress" column
- **THEN** the task moves to "In Progress" column AND task status updates to "in-progress"

#### Scenario: Visual feedback during drag
- **WHEN** user is dragging a task card
- **THEN** the system shows a visual indicator of the drag operation AND highlights valid drop zones

### Requirement: Reorder tasks within column
The system SHALL allow users to reorder tasks within the same column via drag and drop.

#### Scenario: Reorder task position
- **WHEN** user drags a task above another task in the same column
- **THEN** the task order updates to reflect the new position AND the order persists

### Requirement: Column task count
The system SHALL display the count of tasks in each column header.

#### Scenario: Count updates on change
- **WHEN** a task is moved to a different column
- **THEN** both the source and destination column counts update immediately
