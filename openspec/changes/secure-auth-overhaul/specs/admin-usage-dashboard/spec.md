## ADDED Requirements

### Requirement: Bot API requests are logged
The system SHALL log every bot API request to the `api_usage_log` table with: user ID, endpoint path, HTTP method, response status code, and timestamp.

#### Scenario: Successful API request is logged
- **WHEN** a bot sends a valid API request that succeeds
- **THEN** the system inserts a row in `api_usage_log` with the user ID, endpoint, method, status code 200, and current timestamp

#### Scenario: Failed API request is logged
- **WHEN** a bot sends an API request that fails (e.g., 400, 401, 500)
- **THEN** the system inserts a row in `api_usage_log` with the user ID (if identifiable), endpoint, method, error status code, and current timestamp

### Requirement: Admin can view per-user usage summary
The system SHALL provide an admin dashboard tab showing a summary of bot API usage per user. The summary SHALL include: user email, total request count, request count by endpoint, and last active timestamp.

#### Scenario: Admin views usage dashboard with activity
- **WHEN** an admin navigates to the "Usage" tab in the admin panel
- **THEN** the system displays a table with one row per user showing: email, total requests, requests per endpoint, and last active time

#### Scenario: Admin views usage dashboard with no activity
- **WHEN** an admin navigates to the "Usage" tab and no API requests have been logged
- **THEN** the system displays a message "No bot API activity recorded yet"

### Requirement: Admin can filter usage by date range
The system SHALL allow the admin to filter the usage summary by a date range (start date and end date).

#### Scenario: Admin filters usage by date range
- **WHEN** an admin selects a start date and end date on the usage dashboard
- **THEN** the system displays usage data only for API requests within that date range

#### Scenario: Admin clears date filter
- **WHEN** an admin clears the date filter
- **THEN** the system displays usage data for all time

### Requirement: Admin can view usage detail for a specific user
The system SHALL allow the admin to click on a user row to see detailed usage breakdown: list of recent requests with endpoint, method, status code, and timestamp.

#### Scenario: Admin clicks user row for detail
- **WHEN** an admin clicks on a user's row in the usage summary
- **THEN** the system displays a detail view showing the user's recent API requests (most recent first, paginated)
