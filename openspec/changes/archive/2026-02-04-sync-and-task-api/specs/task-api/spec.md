# Task API Spec

## ADDED Requirements

### Requirement: Bot Task Creation

Bots can create tasks via the REST API using their API key.

#### Scenario: Bot creates a task successfully

- **WHEN** a bot sends `POST /api/tasks` with valid API key and task data (title required)
- **THEN** a new task is created in Supabase for the API key's user
- **AND** the response includes the created task with id, status 201

#### Scenario: Bot creates task with optional fields

- **WHEN** a bot sends `POST /api/tasks` with title, description, priority, status, dueDate
- **THEN** all provided fields are saved to the task
- **AND** missing optional fields use defaults (priority: 'none', status: 'todo')

#### Scenario: Bot sends invalid request

- **WHEN** a bot sends `POST /api/tasks` without a title
- **THEN** response is 400 with error message "Title is required"

#### Scenario: Bot sends request without API key

- **WHEN** a request is made to `POST /api/tasks` without X-API-Key header
- **THEN** response is 401 with error message "API key required"

#### Scenario: Bot sends request with invalid API key

- **WHEN** a request is made with an invalid or revoked API key
- **THEN** response is 401 with error message "Invalid API key"
