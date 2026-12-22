# Feature Specification: FastAPI Backend, Neon DB & JWT Authentication

**Feature Branch**: `001-fastapi-backend-auth`  
**Created**: 2026-07-29  
**Status**: Draft  
**Input**: User description: "Phase II - FastAPI Backend, Neon DB & JWT Authentication"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Task CRUD Operations (Priority: P1)

An authenticated user sends API requests to create, view, update, delete,
and toggle tasks. Each request includes a valid JWT token. The system
validates the token, extracts the user ID, and scopes all operations to
that user. Tasks created by one user are never visible to another.

**Why this priority**: Task CRUD is the core backend functionality that
the frontend depends on. Without these endpoints, the application delivers
no value. Authentication and user isolation are inseparably bundled.

**Independent Test**: Using an HTTP client (e.g., curl, Postman), an
authenticated user can create a task, retrieve it, update its title, toggle
its completion status, and delete it. A different user's token cannot access
the first user's tasks.

**Acceptance Scenarios**:

1. **Given** a valid JWT token for User A, **When** they send a POST request
   to create a task, **Then** the task is created with HTTP 201 and returned
   in the response body.
2. **Given** User A has existing tasks, **When** they send a GET request for
   their task list, **Then** only User A's tasks are returned with HTTP 200.
3. **Given** a task owned by User A, **When** User A sends a PUT request to
   update it, **Then** the task is updated and returned with HTTP 200.
4. **Given** a task owned by User A, **When** User A sends a PATCH request
   to toggle completion, **Then** the `completed` field is flipped and
   returned with HTTP 200.
5. **Given** a task owned by User A, **When** User A sends a DELETE request,
   **Then** the task is removed and HTTP 200 is returned.
6. **Given** a valid JWT token for User B, **When** User B sends a GET
   request for User A's task, **Then** HTTP 404 is returned (isolation).

---

### User Story 2 - JWT Authentication & Middleware (Priority: P1)

Every API request (except health checks) must include a valid JWT Bearer
token. The system verifies the token signature using the shared secret,
decodes the user ID, and injects it into the request context. Invalid,
expired, or missing tokens are rejected before reaching any business logic.

**Why this priority**: Authentication is the security gate for all
endpoints. Without it, user isolation is impossible and data is exposed.

**Independent Test**: A request with a missing token returns HTTP 401.
A request with an expired or malformed token returns HTTP 401. A request
with a valid token proceeds to the endpoint handler with the correct
user ID.

**Acceptance Scenarios**:

1. **Given** no Authorization header, **When** any API endpoint is called,
   **Then** HTTP 401 is returned with an error message.
2. **Given** an invalid or expired JWT token, **When** any API endpoint is
   called, **Then** HTTP 401 is returned.
3. **Given** a valid JWT token, **When** any API endpoint is called,
   **Then** the request reaches the handler with the correct `user_id`
   extracted from the token.

---

### User Story 3 - CORS & Error Response Consistency (Priority: P2)

The backend is configured to accept requests from the frontend origin
(`http://localhost:3000`). All error responses follow a consistent JSON
structure with appropriate HTTP status codes.

**Why this priority**: Without CORS, the frontend cannot communicate with
the backend. Consistent error formatting makes frontend error handling
predictable.

**Independent Test**: A preflight OPTIONS request from `http://localhost:3000`
returns the correct CORS headers. An error response (e.g., 404, 401) returns
a consistent JSON structure `{ "error": { "message": "...", "code": "..." } }`.

**Acceptance Scenarios**:

1. **Given** a CORS preflight OPTIONS request from `http://localhost:3000`,
   **When** the backend responds, **Then** the response includes
   `Access-Control-Allow-Origin: http://localhost:3000`.
2. **Given** any error response, **When** the backend returns it,
   **Then** the body follows the format `{ "detail": "..." }` with the
   correct HTTP status code.

---

### Edge Cases

- What happens when the Neon DB connection is lost? The API should return
  HTTP 503 with a clear error message.
- How does the system handle a JWT with a valid signature but no `user_id`
  claim? The middleware should reject it with HTTP 401.
- What happens if a task title exceeds 200 characters? The API should
  return HTTP 422 with a validation error.
- How does the system handle concurrent updates to the same task? The
  last write wins (no optimistic locking in MVP).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST validate JWT tokens from the `Authorization:
  Bearer <token>` header on all endpoints except health checks.
- **FR-002**: System MUST extract the `user_id` from the validated JWT
  token and inject it into the request context.
- **FR-003**: System MUST reject requests with missing, invalid, or expired
  tokens with HTTP 401.
- **FR-004**: System MUST scope all task queries by `user_id` so users can
  only access their own tasks.
- **FR-005**: System MUST provide `GET /api/{user_id}/tasks` returning a
  list of tasks for the authenticated user, with optional `completed`
  query filter.
- **FR-006**: System MUST provide `POST /api/{user_id}/tasks` to create a
  new task with title (required, max 200 chars) and description (optional,
  max 1000 chars), returning HTTP 201.
- **FR-007**: System MUST provide `GET /api/{user_id}/tasks/{id}` to
  retrieve a specific task, returning HTTP 404 if not found or not owned.
- **FR-008**: System MUST provide `PUT /api/{user_id}/tasks/{id}` to
  update a task's title, description, or completion status.
- **FR-009**: System MUST provide `DELETE /api/{user_id}/tasks/{id}` to
  delete a task, returning HTTP 404 if not found or not owned.
- **FR-010**: System MUST provide `PATCH /api/{user_id}/tasks/{id}/complete`
  to toggle the `completed` boolean field.
- **FR-011**: System MUST configure CORS middleware to allow requests from
  `http://localhost:3000` with credentials support.
- **FR-012**: System MUST load environment variables `NEON_DB_URL`,
  `BETTER_AUTH_SECRET`, and `BETTER_AUTH_URL` from `.env`.
- **FR-013**: System MUST enforce max length of 200 characters on task
  title and 1000 characters on task description.
- **FR-014**: System MUST return HTTP 401 for all protected endpoints
  when authentication fails.
- **FR-015**: System MUST return HTTP 404 when a requested task does
  not exist or does not belong to the user.

### Key Entities *(include if feature involves data)*

- **User**: Represents an authenticated person. Has `id` (string PK),
  `email` (unique), and `name`. Managed/referenced via Better Auth JWT
  claims. Not directly created by the backend — users exist in the auth
  system and are referenced by their JWT `sub` or `user_id` claim.
- **Task**: A unit of work owned by a user. Has `id` (integer PK, auto),
  `user_id` (string FK to User), `title` (string, max 200, required),
  `description` (text, max 1000, optional), `completed` (boolean, default
  false), `created_at` (timestamp), `updated_at` (timestamp).

### User Isolation Requirements *(mandatory for multi-user features)*

- **UI-001**: Every data-bearing endpoint MUST scope queries by `user_id`
  extracted from the JWT token.
- **UI-002**: Shared/team resources MUST specify an explicit access control
  model (owner-only, shared, or team-based). For this feature, all tasks
  are owner-only.
- **UI-003**: Test scenarios MUST include a cross-user isolation test
  (User A cannot access User B's data).

### API Contract Validation *(mandatory if feature exposes REST endpoints)*

- **AC-001**: Endpoint paths, HTTP methods, request/response bodies MUST
  match the contracts in `/specs/api/`.
- **AC-002**: Request validation MUST use Pydantic models (backend) or Zod
  schemas (frontend if applicable).
- **AC-003**: Response schemas MUST be documented and stable before frontend
  implementation begins.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user can complete the full task lifecycle (create, read,
  update, toggle, delete) via the API in under 30 seconds with a single
  valid JWT.
- **SC-002**: 100% of API requests without a valid JWT token are rejected
  with HTTP 401 before reaching any business logic.
- **SC-003**: User A's tasks are never returned when User B's token is
  used, verified by cross-user access tests.
- **SC-004**: The backend starts and serves requests within 10 seconds
  of the server process starting.
- **SC-005**: All API error responses follow a consistent JSON format
  with appropriate HTTP status codes.

## Assumptions

- The JWT token is issued by Better Auth (frontend auth system) using the
  same `BETTER_AUTH_SECRET`. The backend only verifies — it does not issue
  tokens.
- The `user_id` field in the JWT payload corresponds to the `id` field
  in the Users table. Users are synchronized from Better Auth on first
  access (if a JWT references a user not yet in the local DB, the backend
  creates a local User record).
- The Neon PostgreSQL database is provisioned and the connection string
  is provided via `NEON_DB_URL`.
- CORS is configured for development; production CORS will be tightened
  to the specific deployment origin.
- Pagination is out of scope for MVP — all tasks are returned in a single
  response.
