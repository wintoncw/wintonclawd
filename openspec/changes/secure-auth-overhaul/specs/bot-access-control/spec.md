## ADDED Requirements

### Requirement: Admin can grant bot access to a user
The system SHALL provide an admin interface to grant bot API access to individual users. Granting access SHALL create a record in the `bot_access_grants` table with the user ID, granting admin, and timestamp.

#### Scenario: Admin grants bot access
- **WHEN** an admin selects a user and clicks "Grant Bot Access"
- **THEN** the system creates a `bot_access_grants` record for that user
- **AND** the user can now see the API key button in their UI

#### Scenario: Admin grants access to already-granted user
- **WHEN** an admin attempts to grant bot access to a user who already has it
- **THEN** the system displays a message "User already has bot access"

### Requirement: Admin can revoke bot access from a user
The system SHALL allow admin to revoke a user's bot API access. Revoking access SHALL delete the record from `bot_access_grants` and invalidate any existing API keys for that user.

#### Scenario: Admin revokes bot access
- **WHEN** an admin selects a user and clicks "Revoke Bot Access"
- **THEN** the system deletes the `bot_access_grants` record for that user
- **AND** all API keys for that user are deleted from the `api_keys` table
- **AND** the user can no longer see the API key button

#### Scenario: Revoked user's bot requests are rejected
- **WHEN** a bot makes an API request with a key belonging to a user whose access was revoked
- **THEN** the system returns 401 with error "Invalid API key"

### Requirement: API key button is hidden for users without bot access
The system SHALL only display the "View API Key" button to users who have a record in the `bot_access_grants` table. Users without bot access SHALL NOT see any bot API-related UI.

#### Scenario: User with bot access sees API key button
- **WHEN** a user with bot access views their profile or settings
- **THEN** the system displays the "View API Key" button

#### Scenario: User without bot access does not see API key button
- **WHEN** a user without bot access views their profile or settings
- **THEN** the system does NOT display the "View API Key" button or any bot API UI

### Requirement: Bot API endpoints check bot access grant
The system SHALL verify that the API key's associated user has an active `bot_access_grants` record on every bot API request, in addition to validating the API key itself.

#### Scenario: Valid API key with active bot access
- **WHEN** a bot sends a request with a valid API key and the user has an active bot access grant
- **THEN** the request is processed normally

#### Scenario: Valid API key but revoked bot access
- **WHEN** a bot sends a request with a valid API key but the user's bot access grant has been removed
- **THEN** the system returns 403 with error "Bot access has been revoked for this user"
