## ADDED Requirements

### Requirement: Persist tasks to browser storage
The system SHALL automatically save all task data to browser localStorage.

#### Scenario: Auto-save on change
- **WHEN** user creates, edits, or deletes a task
- **THEN** the change is immediately persisted to localStorage

#### Scenario: Data survives page reload
- **WHEN** user reloads the page
- **THEN** all tasks and their positions are restored from localStorage

### Requirement: Load data on startup
The system SHALL load saved task data when the application starts.

#### Scenario: Initial load
- **WHEN** application starts
- **THEN** previously saved tasks are loaded and displayed in their correct columns and positions

#### Scenario: First visit empty state
- **WHEN** application starts with no saved data
- **THEN** empty board is shown (no tasks in any column)

### Requirement: IndexedDB fallback
The system SHALL fall back to IndexedDB if localStorage is unavailable or quota exceeded.

#### Scenario: Storage fallback
- **WHEN** localStorage write fails (quota exceeded or unavailable)
- **THEN** system attempts to write to IndexedDB instead

### Requirement: Data export
The system SHALL allow users to export all task data as JSON.

#### Scenario: Export data
- **WHEN** user clicks "Export Data" option
- **THEN** a JSON file containing all tasks downloads

### Requirement: Data import
The system SHALL allow users to import task data from a JSON file.

#### Scenario: Import data
- **WHEN** user uploads a valid JSON export file
- **THEN** imported tasks are merged with or replace existing tasks (user choice)

#### Scenario: Invalid import rejected
- **WHEN** user uploads an invalid file
- **THEN** an error message displays AND no data is modified
