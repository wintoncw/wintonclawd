## ADDED Requirements

### Requirement: User can sign in with email and password
The system SHALL provide a sign-in form accepting email and password. The system SHALL authenticate via Supabase Auth `signInWithPassword`. Only verified users SHALL be allowed to sign in.

#### Scenario: Successful sign-in
- **WHEN** a verified user submits correct email and password
- **THEN** the system creates a session and redirects the user to the Kanban board

#### Scenario: Incorrect password
- **WHEN** a user submits a valid email with an incorrect password
- **THEN** the system displays an error "Invalid email or password"

#### Scenario: Non-existent account
- **WHEN** a user submits an email that has no account
- **THEN** the system displays an error "Invalid email or password"

### Requirement: User can request password reset
The system SHALL provide a "Forgot password?" link on the sign-in form. Clicking it SHALL display a form to enter an email address. The system SHALL call Supabase Auth `resetPasswordForEmail` to send a password reset email.

#### Scenario: Successful password reset request
- **WHEN** a user enters a registered email on the forgot password form
- **THEN** the system sends a password reset email and displays "Check your email for a reset link"

#### Scenario: Password reset for non-existent email
- **WHEN** a user enters an email that has no account
- **THEN** the system displays the same "Check your email for a reset link" message (to prevent email enumeration)

### Requirement: User can set new password via reset link
The system SHALL handle the password reset callback URL. The user MUST be able to enter a new password (minimum 8 characters) and submit it to update their account.

#### Scenario: Successful password reset
- **WHEN** a user clicks a valid reset link and submits a new password (>= 8 characters)
- **THEN** the system updates the password in Supabase Auth and redirects to the sign-in form with a success message

#### Scenario: Reset link expired
- **WHEN** a user clicks an expired password reset link
- **THEN** the system displays an error "This reset link has expired" with an option to request a new one

#### Scenario: New password too short
- **WHEN** a user submits a new password shorter than 8 characters
- **THEN** the system displays an error "Password must be at least 8 characters"

### Requirement: User can sign out
The system SHALL provide a sign-out action that clears the Supabase Auth session and redirects to the sign-in form.

#### Scenario: Successful sign-out
- **WHEN** a signed-in user clicks "Sign out"
- **THEN** the system calls Supabase Auth `signOut`, clears the session cookie, and redirects to the sign-in form
