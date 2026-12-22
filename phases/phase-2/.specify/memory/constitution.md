<!--
  Sync Impact Report
  Version change: 0.1.0 (template) → 1.0.0
  Modified principles: N/A (all new – first substantive fill)
  Added sections: Core Principles (I–VI), Technology Stack Constraints,
    Development Workflow & Quality Gates, Governance
  Removed sections: None
  Templates requiring updates:
    ⚠ pending – .specify/templates/plan-template.md (Constitution Check gates)
    ⚠ pending – .specify/templates/spec-template.md (add user isolation &
      contract compliance validation)
    ⚠ pending – .specify/templates/tasks-template.md (add cross-cutting task
      types for user isolation, type safety, contract testing)
  Follow-up TODOs: None
-->

# Phase II Multi-User Todo Application Constitution

## Core Principles

### I. Spec-First Enforcement (NON-NEGOTIABLE)

No line of code (frontend or backend) shall be written without an explicit,
approved specification in `/specs/`. Every implementation MUST have a
corresponding approved spec before any code is written. Changes to existing
code MUST first update the spec, then the implementation.

**Rationale**: Prevents ad-hoc development, ensures shared understanding
across agents, and maintains a single source of truth for requirements.

### II. Traceability

Every implementation commit, PR, or file change MUST trace back to a defined
user story, API contract, or database schema. Each commit message SHOULD
reference the spec or task ID it implements.

**Rationale**: Enables auditability, simplifies rollback analysis, and
ensures every change has justified purpose.

### III. Automated Validation (NON-NEGOTIABLE)

Manual guessing is strictly prohibited. All functionalities MUST be validated
via automated tests, type checking, and API contracts. The validation pipeline
(typecheck → lint → test) MUST pass before any merge.

**Rationale**: Catches regressions early, enforces contract adherence, and
replaces subjective "looks good" reviews with objective pass/fail gates.

### IV. User Isolation

Every backend query and endpoint MUST enforce strict data filtering by the
authenticated user ID (`user_id`). No endpoint shall return data belonging to
a different user. Cross-user data leaks are unacceptable and treated as
P0 security defects.

**Rationale**: Multi-tenant SaaS requires bulletproof data boundaries;
single SQL omission can expose all user data.

### V. API Contract Compliance

REST endpoints MUST strictly mirror the documented paths, methods, and payload
structures in `/specs/api/`. Deviations require spec updates first, then
implementation alignment. Request/response schemas MUST be validated against
the contract.

**Rationale**: Prevents frontend/backend drift, enables parallel development,
and keeps API documentation as a reliable source of truth.

### VI. Type Safety

Strict TypeScript checking (`strict: true`) on the frontend — no `any` types,
no unchecked casts. Pydantic validation models on the backend — every request
body and query parameter MUST be validated by a Pydantic model before reaching
business logic.

**Rationale**: Catches type errors at compile/startup time rather than
runtime, reducing production incidents and improving developer confidence.

## Technology Stack Constraints

The following technologies are mandated and non-negotiable. Any proposal to
introduce a new dependency or deviate from these MUST go through an ADR.

- **Frontend**: Next.js 14.2.2 (App Router), TypeScript, Tailwind CSS.
- **Backend**: Python FastAPI, SQLModel, Neon Serverless PostgreSQL.
- **Authentication**: Better Auth with JWT plugin implementation.
- **Development Workflow**: Spec-Kit Plus structure with multi-agent
  orchestration (OpenCode CLI agents & skills).

## Development Workflow & Quality Gates

1. **Spec Phase**: Requirements are captured in `/specs/<feature>/spec.md`.
   No implementation work begins without an approved spec.
2. **Plan Phase**: Architecture and design documented in
   `/specs/<feature>/plan.md`. Constitution Check gates are evaluated.
3. **Tasks Phase**: Work broken into testable tasks in
   `/specs/<feature>/tasks.md`, organized by user story priority.
4. **Implementation Phase**: Red-Green-Refactor cycle per task.
   Tests written first (red), then implementation (green), then cleanup
   (refactor).
5. **Quality Gates** (MUST pass before merge):
   - TypeScript `tsc --noEmit` (frontend)
   - Ruff lint + mypy (backend)
   - All automated tests pass
   - API contract validation passes
   - User isolation audit (no endpoint leaks cross-user data)

## Governance

- This constitution supersedes all other practices and guidance documents.
- **Amendments**: Any change to principles, constraints, or governance
  requires a documented proposal, review, and version bump.
- **Versioning Policy**: MAJOR for backward-incompatible principle removals
  or redefinitions; MINOR for new principles or materially expanded guidance;
  PATCH for clarifications, wording, or typo fixes.
- **Compliance Review**: Every PR MUST include a checklist confirming
  adherence to the constitution. Automated gates where possible.
- **Runtime Guidance**: Agents refer to `.opencode/agents/*.md` and
  `.opencode/skills/*/skill.md` for role-specific development guidance.

**Version**: 1.0.0 | **Ratified**: 2026-07-29 | **Last Amended**: 2026-07-29
