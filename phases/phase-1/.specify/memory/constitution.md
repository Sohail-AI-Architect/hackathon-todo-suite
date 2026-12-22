<!--
  Sync Impact Report
  ==================
  Version change: 0.0.0 (new) → 1.0.0
  Modified principles: (none — initial creation)
  Added sections:
    - I. Spec-Driven Development (SDD) Workflow
    - II. Architecture & Storage Constraints
    - III. Technology Stack & Environment
    - IV. Functional Scope (Core Essentials)
    - V. Code Quality & Clean Code Standards
    - Project Structure & Layout
    - Development Execution & Quality Gates
    - Governance
  Removed sections: (none)
  Templates requiring updates:
    - ✅ .specify/templates/plan-template.md (updated: Python 3.13, in-memory storage examples)
    - ✅ .specify/templates/tasks-template.md (updated: removed DB/migrations/auth for in-memory console)
    - ✅ .specify/templates/spec-template.md (no changes needed — already generic)
  Follow-up TODOs: (none — all placeholders resolved)
-->

# Hackathon ToDo Phase I Constitution

## Core Principles

### I. Spec-Driven Development (SDD) Workflow

- The SDD lifecycle MUST be followed strictly in order:
  `/sp.specify` → `/sp.plan` → `/sp.tasks` → `/sp.implement`.
- No code or feature implementation SHALL be performed without a corresponding
  validated specification artifact.
- Specification artifacts are the single source of truth. Any architectural
  change MUST update the plan before source code is modified.
- Skipping or reordering SDD phases is prohibited without documented
  justification and approval.

### II. Architecture & Storage Constraints

- Phase I MUST be a strictly **In-Memory Python Console Application**.
- No persistent storage, databases (SQLite, PostgreSQL, etc.), or external file
  systems SHALL be used for task data.
- All task data MUST reside temporarily in memory using native Python data
  structures (lists, dicts, or equivalent).
- Source code MUST be placed under `src/`. Specification artifacts MUST be
  maintained under `specs/`.

### III. Technology Stack & Environment

- **Language**: Python 3.13+
- **Package Management**: UV (all dependencies, virtual environments, and
  scripts managed via UV).
- **Execution & Generation**: Guided entirely via AI coding assistants
  (e.g., Claude Code) using SpecifyPlus tooling.
- No additional build systems, transpilers, or package managers are permitted
  unless explicitly justified and added via amendment.

### IV. Functional Scope (Core Essentials)

The application MUST implement all five core operations cleanly:

- **Add Task**: Create new items with a mandatory title and optional description.
- **Delete Task**: Remove existing items securely by their unique ID.
- **Update Task**: Modify the title or description of an existing task.
- **View Task List**: Display all tasks with visible status indicators
  (complete/incomplete).
- **Mark as Complete/Incomplete**: Toggle the completion status of any task.

No feature beyond these five SHALL be implemented in Phase I without a prior
specification amendment.

### V. Code Quality & Clean Code Standards

- **Modular Design**: Enforce Python module separation (models, services, CLI)
  with single-responsibility functions.
- **Type Hints**: All function signatures MUST include full type annotations.
  No `Any` or untyped parameters unless explicitly justified.
- **Docstrings**: Every module, class, and public function MUST have a
  comprehensive docstring describing purpose, parameters, and return values.
- **Error Handling**: All invalid user inputs MUST be caught and reported with
  helpful, human-readable messages. The console loop MUST NOT crash under any
  input condition.
- **Console UX**: Prompts and outputs MUST be clean, intuitive, and consistent
  in style.

## Project Structure & Layout

### Directory Conventions

```text
/root
├── src/             # All application source code
│   ├── models/      # Data models (task, list, etc.)
│   ├── services/    # Business logic layer
│   └── cli/         # Console interface (input parsing, display)
├── specs/           # Feature specifications and plans
│   └── <feature>/   # Per-feature artifacts (spec, plan, tasks)
├── tests/           # Tests (unit, integration, contract if applicable)
├── .specify/        # SpecKit Plus tooling, templates, and memory
└── history/         # Prompt History Records and ADRs
    ├── prompts/
    └── adr/
```

### Naming & Organization

- Files use `snake_case.py` (PEP 8).
- Test files mirror source paths under `tests/` with `test_` prefix.
- Specification files use lowercase kebab-case for feature directory names.

## Development Execution & Quality Gates

### SDD Lifecycle Enforcement

Every feature must pass through these gates in order:

1. **Spec Gate** (`/sp.specify`): User stories, requirements, and acceptance
   criteria defined. MUST be reviewed and approved before planning.
2. **Plan Gate** (`/sp.plan`): Architecture decisions, data model, and
   technical approach documented. MUST pass Constitution Check before design.
3. **Tasks Gate** (`/sp.tasks`): Testable task breakdown with execution order.
   Each task must map to a spec requirement.
4. **Implementation Gate** (`/sp.implement`): Code written per tasks,
   validated against spec, and compliant with all constitutional principles.

### AI-Assisted Execution

- All code generation, refactoring, and testing is performed by AI coding
  assistants. Human review is required at each gate.
- The assistant MUST cite the relevant constitution principle when justifying
  design decisions.

## Governance

### Authority

This constitution supersedes all ad-hoc practices, personal preferences, and
external style guides. In case of conflict, the constitution governs.

### Amendment Procedure

1. A documented proposal describing the change, rationale, and impact analysis.
2. Review against existing principles for conflicts.
3. Approval by the project owner or delegated authority.
4. Version bump per the policy below.
5. Update dependent templates and propagate to active feature artifacts.

### Versioning Policy

- **MAJOR** (x.0.0): Backward incompatible governance change — principle
  removed or redefined, non-negotiable rule relaxed.
- **MINOR** (0.x.0): New principle or section added, materially expanded
  guidance, new constraint introduced.
- **PATCH** (0.0.x): Clarifications, wording improvements, typo fixes,
  non-semantic refinements.

### Compliance Review

- Every plan template MUST include a "Constitution Check" section verifying
  alignment before proceeding.
- Feature tasks MUST reference the constitutional principles they satisfy.
- Violations must be documented in the Complexity Tracking section of the plan.

**Version**: 1.0.0 | **Ratified**: 2026-07-29 | **Last Amended**: 2026-07-29
