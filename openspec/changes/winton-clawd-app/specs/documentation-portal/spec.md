## ADDED Requirements

### Requirement: Documentation section accessible
The system SHALL provide a dedicated documentation section accessible from the main navigation.

#### Scenario: Navigate to docs
- **WHEN** user clicks "Docs" or "Documentation" in navigation
- **THEN** the documentation portal view opens

### Requirement: Display markdown documents
The system SHALL render markdown documentation files as formatted HTML.

#### Scenario: Render markdown
- **WHEN** user opens a documentation page
- **THEN** markdown content renders with proper headings, lists, code blocks, and links

### Requirement: Document navigation sidebar
The system SHALL display a sidebar listing all available documentation pages.

#### Scenario: Browse documents
- **WHEN** documentation portal is open
- **THEN** a sidebar shows a list of all documentation files organized by category

#### Scenario: Click to navigate
- **WHEN** user clicks a document title in sidebar
- **THEN** that document's content displays in the main content area

### Requirement: Project progress tracking
The system SHALL display project progress information within the documentation portal.

#### Scenario: View progress
- **WHEN** user opens "Progress" document
- **THEN** current project progress, milestones, and completion status are displayed

### Requirement: Decision log
The system SHALL maintain a decisions document tracking key project decisions.

#### Scenario: View decisions
- **WHEN** user opens "Decisions" document
- **THEN** a chronological list of project decisions with context is displayed

### Requirement: Search documentation
The system SHALL allow users to search across all documentation.

#### Scenario: Search for term
- **WHEN** user types a search term in the docs search box
- **THEN** matching documents and sections are listed as results
