## ADDED Requirements

### Requirement: User can sign up with email and password
The system SHALL provide a sign-up form accepting email and password. The system SHALL create a new user account via Supabase Auth upon valid submission. The password MUST be at least 8 characters.

#### Scenario: Successful sign-up
- **WHEN** a user submits a valid email and password (>= 8 characters) on the sign-up form
- **THEN** the system creates a new Supabase Auth user and sends a verification email to the provided address
- **AND** the system displays a "Check your email to verify your account" message

#### Scenario: Sign-up with existing email
- **WHEN** a user submits an email that is already registered
- **THEN** the system displays an error "An account with this email already exists"

#### Scenario: Sign-up with weak password
- **WHEN** a user submits a password shorter than 8 characters
- **THEN** the system displays an error "Password must be at least 8 characters"

#### Scenario: Sign-up with invalid email
- **WHEN** a user submits an invalid email format
- **THEN** the system displays an error "Please enter a valid email address"

### Requirement: User must verify email before signing in
The system SHALL prevent unverified users from signing in. Supabase Auth sends a verification email with a confirmation link upon sign-up. The user MUST click the link to verify their account.

#### Scenario: Unverified user attempts sign-in
- **WHEN** a user who has not verified their email attempts to sign in
- **THEN** the system displays an error "Please verify your email before signing in"

#### Scenario: User clicks verification link
- **WHEN** a user clicks the email verification link
- **THEN** the system marks their account as verified in Supabase Auth
- **AND** the user is redirected to the app with a success message

#### Scenario: Verification link expired
- **WHEN** a user clicks an expired verification link
- **THEN** the system displays an error with an option to resend the verification email

### Requirement: Verified user must pass allowlist check
The system SHALL check the `allowed_users` table after email verification. If the allowlist is empty, all verified users are allowed. If the allowlist has entries, only listed emails can access the board.

#### Scenario: Verified user on allowlist
- **WHEN** a verified user signs in and their email is in the `allowed_users` table
- **THEN** the system grants access to the Kanban board

#### Scenario: Verified user not on allowlist
- **WHEN** a verified user signs in and the `allowed_users` table is non-empty and their email is NOT in it
- **THEN** the system displays the access denied page

#### Scenario: Empty allowlist allows all verified users
- **WHEN** a verified user signs in and the `allowed_users` table has zero entries
- **THEN** the system grants access to the Kanban board
