# AGENTS.md

## Purpose
This repository contains a production-oriented Law Office Management System built with React, Vite, TailwindCSS, Firebase, and React Router. AI coding agents working in this codebase must preserve the existing architecture, business rules, security model, and user experience.

The primary objective is to make incremental, safe, and maintainable improvements without introducing breaking changes.

---

## Project Overview
This application supports the core operations of a legal office, including:

- Dashboard
- Clients
- Cases
- Sessions
- Tasks
- Finance
- Calendar
- Reports
- Activity Logs
- Notifications
- Global Search
- AI Assistant
- User Management
- Permissions
- Backup & Restore
- Case Files

The system is expected to remain:

- Production-ready
- Secure
- Fast
- Modular
- Maintainable
- Responsive
- RTL-compatible
- Internationalized
- Accessible

---

## Technology Stack

### Frontend
- React
- Vite
- TailwindCSS
- React Router
- React i18next

### Backend / Services
- Firebase Firestore
- Firebase Authentication
- Firebase Storage

### Libraries
- jsPDF
- html2canvas
- XLSX
- Recharts

---

## Repository Structure

Use the existing structure and keep related logic together.

| Path | Purpose |
| --- | --- |
| src/pages | Route-level pages and screen components |
| src/features | Feature slices grouped by domain, with page logic and feature utilities kept together |
| src/components | Shared UI and feature-specific components |
| src/components/common | Reusable UI building blocks |
| src/components/calendar | Calendar-related UI |
| src/components/reports | Report components |
| src/context | Global context providers |
| src/hooks | Custom hooks for shared logic |
| src/utils | Helper functions, export utilities, logging, permissions |
| src/config | App configuration |
| src/assets | Fonts, images, and static assets |
| public | Public static files |
| src/i18n.js | Global translation configuration |
| src/firebase.js | Firebase initialization |

---

## Core Engineering Rules

### 1. Preserve the existing architecture
Do not rewrite the application structure unless explicitly requested. Prefer localized, incremental changes.

### 2. Preserve business logic
Do not remove working features or alter business workflows unless required by the task.

### 3. Avoid breaking changes
Any change must remain compatible with the current application and user expectations.

### 4. Prefer minimal, targeted edits
Make the smallest change that solves the problem while preserving the current system behavior.

### 5. Explain significant changes
If a change affects architecture, data structure, permissions, or workflow, briefly explain the reasoning.

---

## Coding Standards

### Language and style
- Use JavaScript/JSX for the current codebase.
- Prefer functional components.
- Keep code readable, explicit, and maintainable.
- Avoid unnecessary abstraction.

### Naming conventions
- Components: PascalCase
- Hooks: start with use, for example useDashboardStats
- Utility functions: camelCase
- Constants: UPPER_SNAKE_CASE
- Files: use descriptive names matching their purpose

### Component organization
- Keep route-level views in src/pages.
- Keep cohesive feature logic in src/features/<feature>.
- Use thin wrappers in src/pages when a route entry is needed for a feature that lives under src/features.
- Place reusable UI in src/components.
- Keep feature-specific components near their feature folder.
- Avoid putting page-specific UI into shared folders unless it is genuinely reusable.

### Hook organization
- Put reusable stateful logic in src/hooks.
- Keep hooks focused on one responsibility.
- Avoid mixing unrelated concerns inside a hook.

### File organization
- Keep logic, markup, and styling close to the component that needs them.
- Split large files when they become hard to understand.
- Prefer clarity over cleverness.
- For features that have a page plus helper logic, keep the implementation under src/features/<feature> and expose only a lightweight page wrapper from src/pages when necessary.

### Import ordering
Keep imports ordered in a predictable way:

1. External libraries
2. Internal app modules
3. Relative imports
4. Styles/assets

Example:

```jsx
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { db } from "../firebase";
import { useDashboardStats } from "../hooks/useDashboardStats";
```

### Function ordering
Within a component or module:

1. Constants
2. Hooks
3. Memoized values
4. Event handlers
5. Effects
6. Conditional rendering / return

### State ordering
Keep state grouped logically and initialized near related logic. Prefer simple, readable state structures.

### JSX ordering
Keep JSX consistent and readable:

- Use clear structure
- Preserve indentation
- Keep layout sections predictable
- Avoid deeply nested conditionals when they reduce readability

---

## UI Standards
Every page should follow the same visual and structural language.

### Required page sections
Each main page should typically include:

- Header
- Statistics cards
- Search
- Filters (when needed)
- Actions toolbar
- Table or content list
- Empty state
- Loading state
- Responsive layout
- Dark mode support

### Design consistency
- Keep the current design language intact.
- Do not introduce disconnected UI styles.
- Preserve spacing, typography, and component behavior.
- Ensure the interface remains clean and polished.

### Responsive behavior
- Use responsive layouts that work across desktop and tablet.
- Do not break RTL layout.
- Avoid fixed widths that cause layout issues on smaller screens.

---

## Table Standard
Every table should follow the same base standard.

### Required table behaviors
- Sticky header
- Zebra rows
- Hover effects
- Responsive layout
- Empty state
- Loading state
- Actions column

### Required actions
Each table row should support:

- Preview
- Edit
- Delete

Keep the actions consistent with the existing UI patterns.

---

## Form Standard
Forms must remain consistent and accessible.

### Form requirements
- Use labels for every field
- Mark required fields with *
- Mark optional fields with (Optional)
- Group content with section headers
- Keep forms responsive
- Support dark mode

### Form quality
- Validate required fields clearly
- Preserve existing input patterns
- Avoid introducing inconsistent field layouts

---

## Profile Pages
Every main entity should have a dedicated profile page.

### Standard profile structure
- Basic information
- Statistics
- Related records
- Files
- Activity timeline

When adding or modifying an entity profile, preserve this structure unless the task explicitly requests a different layout.

---

## Firebase and Data Model Rules
The Firestore schema is a critical part of this application.

### Never do the following
- Rename collections
- Rename fields
- Remove existing fields without migration strategy
- Break the Firestore schema

### Always do the following
- Use the existing collections and field names
- Preserve backward compatibility
- Keep data shape stable unless migration is explicitly required
- Be careful when introducing new fields

### Existing core collections
- clients
- cases
- sessions
- money
- activity_logs
- caseFiles
- tasks
- users

If a feature requires a new field, prefer a safe default and ensure existing data remains compatible.

---

## Permissions Rules
Respect the existing permission model at all times.

### Never bypass
- Create permissions
- Update permissions
- Delete permissions
- View permissions

Use the existing permission checks and route guards. Do not create shortcuts that expose protected features to unauthorized users.

---

## Activity Logs
Every important action should create an activity log entry when appropriate.

### Expected log actions
- CREATE
- UPDATE
- DELETE
- LOGIN
- LOGOUT
- EXPORT
- VIEW PROFILE
- CHANGE STATUS

When implementing new features, preserve or extend the current activity logging behavior rather than bypassing it.

---

## Notifications
The notification system is part of the product behavior and should be preserved.

Do not remove or weaken notification generation when changing related workflows.

---

## Internationalization
Do not hardcode user-facing text.

### Translation rule
Always use:

```jsx
t("key")
```

### Translation requirement
Every new UI string must be added to the translation resources in src/i18n.js for both Arabic and English.

Keep the Arabic and English translations consistent with the existing style and tone.

---

## Performance Guidelines
Prefer efficient and predictable rendering.

### Favor
- useMemo for expensive derived values
- useCallback when callback identity matters
- memoized computations where appropriate
- minimizing duplicate queries and re-renders

### Avoid
- unnecessary re-renders
- repeated data fetching when cached data is already available
- large inline computations inside render paths

---

## Security Guidelines
Protect the application and its data.

### Never
- Expose API keys or secrets in client code
- Bypass permissions checks
- Trust client-side validation alone
- Introduce insecure data access patterns

### Always
- Keep authentication and authorization logic intact
- Respect Firebase rules and app-level permission checks
- Be careful with user input and file handling

---

## Code Review Checklist
Before finishing a change, review the file and verify the following:

- [ ] The entire file was reviewed
- [ ] No obvious bugs were introduced
- [ ] Duplicate code was reduced where appropriate
- [ ] Dead code was not left behind
- [ ] Performance issues were considered
- [ ] Accessibility issues were addressed
- [ ] Translation issues were checked
- [ ] Responsive behavior was preserved
- [ ] Business logic was preserved
- [ ] The change remains production-ready

---

## Agent Workflow
When modifying this project:

1. Read the relevant files before editing.
2. Understand the current feature and surrounding context.
3. Preserve existing patterns and conventions.
4. Make the smallest safe change.
5. Update translations and UI text where necessary.
6. Verify that the change does not break routing, permissions, or data flow.
7. Keep the result maintainable and production-ready.

---

## Output Rules for AI Agents
Agents should:

- Never rewrite the architecture without explicit instruction
- Never remove working features
- Never introduce breaking changes
- Prefer incremental improvements
- Explain significant architectural changes
- Keep the project secure, stable, and maintainable

When uncertainty exists, prefer preserving the current implementation and asking for clarification rather than making risky changes.
