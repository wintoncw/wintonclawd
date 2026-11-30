## ADDED Requirements

### Requirement: User can sign in with GitHub
The system SHALL display a "Sign in with GitHub" button on the auth form. Clicking it SHALL initiate the Supabase Auth OAuth flow with GitHub as the provider. Upon successful OAuth, the user SHALL be signed in and redirected to the Kanban board.

#### Scenario: Successful GitHub sign-in (new user)
- **WHEN** a user clicks "Sign in with GitHub" and authorizes the app on GitHub
- **THEN** the system creates a new Supabase Auth user linked to their GitHub account
- **AND** the system checks the allowlist and grants or denies access accordingly
- **AND** no separate email verification is required (GitHub email is trusted)

#### Scenario: Successful GitHub sign-in (existing user)
- **WHEN** a user who already has an account clicks "Sign in with GitHub" and their GitHub email matches
- **THEN** the system signs them in and links the GitHub identity to their existing account

#### Scenario: GitHub authorization denied
- **WHEN** a user clicks "Sign in with GitHub" but cancels or denies authorization on GitHub
- **THEN** the system returns to the sign-in form with a message "GitHub sign-in was cancelled"

### Requirement: User can sign in with Google
The system SHALL display a "Sign in with Google" button on the auth form. Clicking it SHALL initiate the Supabase Auth OAuth flow with Google as the provider. Upon successful OAuth, the user SHALL be signed in and redirected to the Kanban board.

#### Scenario: Successful Google sign-in (new user)
- **WHEN** a user clicks "Sign in with Google" and authorizes the app on Google
- **THEN** the system creates a new Supabase Auth user linked to their Google account
- **AND** the system checks the allowlist and grants or denies access accordingly
- **AND** no separate email verification is required (Google email is trusted)

#### Scenario: Successful Google sign-in (existing user)
- **WHEN** a user who already has an account clicks "Sign in with Google" and their Google email matches
- **THEN** the system signs them in and links the Google identity to their existing account

#### Scenario: Google authorization denied
- **WHEN** a user clicks "Sign in with Google" but cancels or denies authorization on Google
- **THEN** the system returns to the sign-in form with a message "Google sign-in was cancelled"

### Requirement: OAuth users are subject to allowlist
OAuth users (GitHub and Google) SHALL be subject to the same `allowed_users` allowlist check as email/password users.

#### Scenario: OAuth user not on allowlist
- **WHEN** an OAuth user signs in and the `allowed_users` table is non-empty and their email is NOT in it
- **THEN** the system displays the access denied page
