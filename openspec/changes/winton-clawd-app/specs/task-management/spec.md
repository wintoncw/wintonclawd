## ADDED Requirements

### Requirement: Create new task
The system SHALL allow users to create new tasks with a title.

#### Scenario: Create task with title only
- **WHEN** user clicks "Add Task" button and enters a title
- **THEN** a new task is created in the "Todo" column with the given title

#### Scenario: Create task with all fields
- **WHEN** user creates a task with title, description, priority, and due date
- **THEN** the task is created with all specified fields populated

### Requirement: Edit existing task
The system SHALL allow users to edit any field of an existing task.

#### Scenario: Edit task title
- **WHEN** user clicks on a task card and modifies the title
- **THEN** the task title updates and changes persist

#### Scenario: Edit task via modal
- **WHEN** user clicks on a task card
- **THEN** a modal opens showing all task fields (title, description, priority, due date, status) for editing

### Requirement: Delete task
The system SHALL allow users to delete tasks with confirmation.

#### Scenario: Delete with confirmation
- **WHEN** user clicks delete button on a task
- **THEN** a confirmation dialog appears AND task is only deleted if user confirms

### Requirement: Task priority levels
The system SHALL support four priority levels: None, Low, Medium, High.

#### Scenario: Set priority on creation
- **WHEN** user creates a task and selects "High" priority
- **THEN** the task is created with high priority AND displays a visual priority indicator

#### Scenario: Priority visual distinction
- **WHEN** tasks with different priorities are displayed
- **THEN** each priority level has a distinct visual indicator (color or icon)

### Requirement: Task due dates
The system SHALL support optional due dates for tasks.

#### Scenario: Set due date
- **WHEN** user sets a due date on a task
- **THEN** the due date displays on the task card

#### Scenario: Overdue indication
- **WHEN** a task's due date has passed AND the task is not in "Done" column
- **THEN** the task card displays an overdue visual indicator

### Requirement: Task description
The system SHALL support an optional description field for tasks.

#### Scenario: View description
- **WHEN** user opens task detail modal
- **THEN** the full description is visible and editable
