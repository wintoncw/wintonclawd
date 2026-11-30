# LocalStorage Merge Spec

## ADDED Requirements

### Requirement: Merge localStorage Tasks on Login

When a user logs in, any tasks in localStorage should be uploaded to Supabase before loading remote data.

#### Scenario: User logs in with localStorage tasks

- **WHEN** a user logs in and has tasks in localStorage
- **AND** those task IDs don't exist in Supabase
- **THEN** the localStorage tasks are inserted into Supabase with the user's ID
- **AND** the tasks then appear in the loaded task list

#### Scenario: User logs in with localStorage tasks that already exist in Supabase

- **WHEN** a user logs in and has tasks in localStorage
- **AND** some task IDs already exist in Supabase
- **THEN** existing tasks are NOT duplicated (skip or update based on timestamp)
- **AND** new tasks are inserted

#### Scenario: User logs in with empty localStorage

- **WHEN** a user logs in and has no tasks in localStorage
- **THEN** only Supabase tasks are loaded (no merge needed)

#### Scenario: User logs in while offline

- **WHEN** a user logs in but is offline
- **THEN** localStorage tasks remain in localStorage
- **AND** tasks are queued for sync when back online
