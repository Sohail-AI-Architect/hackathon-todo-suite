# Implementation Plan: FastAPI Backend, Neon DB & JWT Authentication

**Branch**: `001-fastapi-backend-auth` | **Date**: 2026-07-29 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/001-fastapi-backend-auth/spec.md`

## Summary

Build the Python FastAPI backend with SQLModel and Neon Serverless PostgreSQL.
Implement JWT token verification middleware using the shared Better Auth
secret, then expose RESTful CRUD endpoints for multi-user task management
with strict user isolation via `user_id` scoping.

## Technical Context

**Language/Version**: Python 3.12+  
**Primary Dependencies**: fastapi, uvicorn, sqlmodel, psycopg2-binary,
  python-dotenv, pyjwt, pydantic  
**Storage**: Neon Serverless PostgreSQL (via SQLModel ORM)  
**Testing**: pytest + httpx (FastAPI TestClient)  
**Target Platform**: Linux server (uvicorn ASGI server)  
**Project Type**: Web application (backend layer)  
**Performance Goals**: API response <200ms p95 for CRUD; server starts in
  <10s  
**Constraints**: JWT auth required on all endpoints except health; strict
  user isolation; Pydantic validation on all inputs  
**Scale/Scope**: Multi-user task management; single-user view per request

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Gates derived from Phase II Multi-User Todo Application Constitution v1.0.0:

1. **Spec-First Enforcement** — Does every code change in this plan originate
   from an approved `/specs/` document? **YES** — spec.md defines all FRs.
2. **Traceability** — Are all changes traceable to a user story, API contract,
   or DB schema? **YES** — every endpoint maps to US1-US3 and FR-005 to
   FR-015.
3. **Automated Validation** — Does the plan include automated tests, type
   checking, and contract validation in the task breakdown? **YES** — pytest
   for unit/integration, Pydantic for schema validation.
4. **User Isolation** — Does the data model and every endpoint enforce
   `user_id` scoping? **YES** — JWT middleware extracts user_id, all queries
   filter by it per UI-001/UI-002.
5. **API Contract Compliance** — Do all proposed endpoints match the
   documented paths/methods/payloads in `/specs/api/`? **YES** — 6 endpoints
   defined in spec match the contracts.
6. **Type Safety** — Does the plan account for strict TypeScript and Pydantic
   validations? **YES** — Pydantic/SQLModel models validate all inputs.

All gates pass. No violations to track.

## Project Structure

### Documentation (this feature)

```text
specs/001-fastapi-backend-auth/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
└── tasks.md             # Phase 2 output (/sp.tasks)
```

### Source Code (repository root)

```text
backend/
├── main.py              # FastAPI app, CORS, endpoint routes
├── models.py            # SQLModel table definitions
├── auth.py              # JWT verification dependency
├── schemas.py           # Pydantic request/response models
├── database.py          # Database engine and session
├── .env                 # Environment variables
└── requirements.txt     # Python dependencies
```

**Structure Decision**: Web application — backend only. Single-directory
layout with clear separation of concerns (models, auth, routes, schemas,
database). The frontend lives in a separate `frontend/` directory.

## Complexity Tracking

> No constitution violations detected — this section is intentionally empty.
