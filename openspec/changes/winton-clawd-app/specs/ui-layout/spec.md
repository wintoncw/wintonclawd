## ADDED Requirements

### Requirement: Responsive layout
The system SHALL provide a responsive layout that works on desktop, tablet, and mobile.

#### Scenario: Desktop view
- **WHEN** viewport width is >= 1024px
- **THEN** all three Kanban columns display side by side

#### Scenario: Tablet view
- **WHEN** viewport width is between 768px and 1023px
- **THEN** columns stack or scroll horizontally to fit

#### Scenario: Mobile view
- **WHEN** viewport width is < 768px
- **THEN** columns display one at a time with swipe/tab navigation between them

### Requirement: Header with navigation
The system SHALL display a header with the app name, navigation links, and activity indicator.

#### Scenario: Header elements
- **WHEN** application loads
- **THEN** header shows: activity indicator (left), app name (center/left), navigation links (right)

### Requirement: Dark mode support
The system SHALL support both light and dark color themes.

#### Scenario: Toggle theme
- **WHEN** user clicks theme toggle button
- **THEN** the entire UI switches between light and dark themes

#### Scenario: Persist theme preference
- **WHEN** user sets a theme preference
- **THEN** the preference persists across sessions

#### Scenario: System preference default
- **WHEN** user has not set a preference
- **THEN** theme matches the operating system preference

### Requirement: Consistent styling with Tailwind
The system SHALL use Tailwind CSS for all styling.

#### Scenario: Tailwind classes
- **WHEN** examining any component
- **THEN** styling is implemented via Tailwind utility classes

### Requirement: Accessible design
The system SHALL meet WCAG 2.1 AA accessibility standards.

#### Scenario: Keyboard navigation
- **WHEN** user navigates with keyboard only
- **THEN** all interactive elements are reachable and usable

#### Scenario: Screen reader compatibility
- **WHEN** using a screen reader
- **THEN** all content and actions are properly announced

### Requirement: Loading states
The system SHALL display loading indicators during async operations.

#### Scenario: Initial load skeleton
- **WHEN** application is loading initial data
- **THEN** skeleton loaders or spinners display in place of content
