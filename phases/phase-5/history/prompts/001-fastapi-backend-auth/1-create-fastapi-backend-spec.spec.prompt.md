---
id: 1
title: create-fastapi-backend-spec
stage: spec
date: 2026-07-29
surface: agent
model: oc/deepseek-v4-flash-free
feature: 001-fastapi-backend-auth
branch: 001-fastapi-backend-auth
user: dev-sohail
command: "/sp.specify"
labels: ["spec", "backend", "fastapi", "jwt", "neon-db", "phase-ii"]
links:
  spec: specs/001-fastapi-backend-auth/spec.md
  ticket: null
  adr: null
  pr: null
files:
  - specs/001-fastapi-backend-auth/spec.md
  - specs/001-fastapi-backend-auth/checklists/requirements.md
tests:
  - null
---

## Prompt

```text
# Specification: Phase II - FastAPI Backend, Neon DB & JWT Authentication

## 1. Overview & Objectives
Build a high-performance Python **FastAPI** backend integrated with **SQLModel** and **Neon Serverless PostgreSQL**. The backend must securely handle RESTful API endpoints for multi-user task management, enforcing strict user isolation and validating JWT tokens issued by Better Auth from the Next.js frontend.

## 2. Environment Configuration (.env)
The backend must load and utilize the following environment variables:
- `NEON_DB_URL=postgresql://user:password@ep-example-123456.us-east-2.aws.neon.tech/neondb?sslmode=require`
- `BETTER_AUTH_SECRET=your-secret-key-at-least-32-chars-long`
- `BETTER_AUTH_URL=http://localhost:3000/`

## 3. Database Schema (SQLModel)
- **Users Table (Managed / Referenced via Auth):**
  - `id`: String (Primary Key)
  - `email`: String (Unique)
  - `name`: String
- **Tasks Table:**
  - `id`: Integer (Primary Key, Auto-increment)
  - `user_id`: String (Foreign Key / Reference to authenticated user ID)
  - `title`: String (Required, max 200 chars)
  - `description`: Text (Optional, max 1000 chars)
  - `completed`: Boolean (Default: `false`)
  - `created_at`: Timestamp
  - `updated_at`: Timestamp

## 4. Security & JWT Middleware
- Implement a security dependency/middleware that intercepts incoming requests.
- Extract the JWT token from the `Authorization: Bearer <token>` header.
- Verify the token signature using the shared secret (`BETTER_AUTH_SECRET`).
- Decode and inject the authenticated user's ID into request contexts to ensure strict data isolation.

## 5. RESTful API Endpoints
All endpoints must be prefixed under `/api/{user_id}/tasks` (or validated against the authenticated user ID):
- `GET /api/{user_id}/tasks`: List all tasks belonging to the user (with optional status filtering).
- `POST /api/{user_id}/tasks`: Create a new task linked to the user.
- `GET /api/{user_id}/tasks/{id}`: Get specific task details.
- `PUT /api/{user_id}/tasks/{id}`: Update task information.
- `DELETE /api/{user_id}/tasks/{id}`: Delete a task.
- `PATCH /api/{user_id}/tasks/{id}/complete`: Toggle task completion status.

## 6. Integration & CORS Requirements
- Configure FastAPI CORS middleware to allow requests seamlessly from `http://localhost:3000` (Next.js frontend).
- Handle proper HTTP status codes (`200`, `201`, `401 Unauthorized`, `404 Not Found`).
```

## Response snapshot

Created feature branch `001-fastapi-backend-auth` and wrote the feature
specification at `specs/001-fastapi-backend-auth/spec.md`. The spec defines 3
user stories (P1: Task CRUD Operations, P1: JWT Authentication & Middleware,
P2: CORS & Error Response Consistency), 15 functional requirements, user
isolation and API contract validation sections, and 5 measurable success
criteria. The assumptions section documents user sync strategy and development
CORS scope. Quality checklist at
`specs/001-fastapi-backend-auth/checklists/requirements.md` validates all
items pass with no [NEEDS CLARIFICATION] markers.

## Outcome

- âœ… Impact: Feature spec created for FastAPI Backend, Neon DB & JWT
  Authentication on branch 001-fastapi-backend-auth. Ready for `/sp.plan`.
- ðŸ§ª Tests: N/A (spec phase â€” no tests to run)
- ðŸ“ Files: specs/001-fastapi-backend-auth/spec.md (created),
  specs/001-fastapi-backend-auth/checklists/requirements.md (created)
- ðŸ” Next prompts: Run `/sp.plan` to generate architecture design, data model,
  and API contracts for this feature.
- ðŸ§  Reflection: User provided a comprehensive and detailed feature
  description covering database schema, endpoints, security middleware, CORS,
  and environment configuration. No clarifications needed â€” all details
  explicitly defined.

## Evaluation notes (flywheel)

- Failure modes observed: None
- Graders run and results (PASS/FAIL): N/A
- Prompt variant (if applicable): spec-template-fill
- Next experiment (smallest change to try): None
