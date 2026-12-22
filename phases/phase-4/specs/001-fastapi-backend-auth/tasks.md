---

description: "Task list for FastAPI Backend, Neon DB & JWT Authentication feature"
---

# Tasks: FastAPI Backend, Neon DB & JWT Authentication

**Input**: Design documents from `/specs/001-fastapi-backend-auth/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Test tasks are NOT included — spec does not request TDD. Testing infrastructure is set up in Phase 1.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Web app**: `backend/`
- All paths relative to repository root.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [x] T001 Create `backend/` directory with Python virtual environment and install dependencies
- [x] T002 [P] Create requirements.txt at `backend/requirements.txt` with fastapi, uvicorn, sqlmodel, asyncpg, python-dotenv, pyjwt, pydantic, pytest, httpx
- [x] T003 [P] Create .env file at `backend/.env` with NEON_DB_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T004 Create database engine and session management at `backend/database.py` using SQLModel and Neon PostgreSQL
- [x] T005 [P] Create SQLModel models (User and Task tables) at `backend/models.py`
- [x] T006 [P] Create Pydantic request/response schemas at `backend/schemas.py`

### Cross-Cutting Constitution Tasks (MUST be included in every feature)

Based on Phase II Multi-User Todo Constitution v1.0.0:

- [x] T007 [P] User Isolation: Verify every endpoint filters by `user_id` from JWT (enforced in all query functions)
- [x] T008 [P] API Contract Compliance: Validate all endpoint paths and payloads match contracts in `specs/001-fastapi-backend-auth/contracts/`
- [x] T009 [P] Type Safety: Use Pydantic/SQLModel models for all request validation
- [x] T010 [P] Automated Validation: Configure pytest with httpx in `backend/`

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 2 - JWT Authentication & Middleware (Priority: P1) 🎯 MVP

**Goal**: Every API request is protected by JWT Bearer token verification. The middleware extracts the authenticated user ID and injects it into the request context.

**Independent Test**: A request with a missing or invalid token returns HTTP 401. A request with a valid token proceeds to the handler with the correct user ID.

### Implementation for User Story 2

- [x] T011 [P] [US2] Create JWT verification dependency at `backend/auth.py` using PyJWT and BETTER_AUTH_SECRET
- [x] T012 [P] [US2] Create FastAPI app entry point at `backend/main.py` with CORS middleware for `http://localhost:3000`
- [x] T013 [US2] Implement `get_current_user` dependency that decodes JWT, extracts user_id, and returns it
- [x] T014 [US2] Implement user auto-creation in `backend/models.py`: if JWT user_id not in DB, create User record on first access
- [x] T015 [US2] Add health check endpoint at `GET /health` in `backend/main.py` (no auth required)

**Checkpoint**: At this point, User Story 2 should be fully functional. All endpoints are protected.

---

## Phase 4: User Story 1 - Task CRUD Operations (Priority: P1) 🎯 MVP

**Goal**: Authenticated users can create, read, update, toggle, and delete their own tasks. User A cannot access User B's tasks.

**Independent Test**: Using curl/Postman with a valid JWT, a user can perform the full task lifecycle. A different user's token cannot access the first user's tasks.

### Implementation for User Story 1

- [x] T016 [P] [US1] Implement GET /api/tasks endpoint in `backend/main.py` (list tasks, optional `completed` filter)
- [x] T017 [P] [US1] Implement POST /api/tasks endpoint in `backend/main.py` (create task, return 201)
- [x] T018 [P] [US1] Implement GET /api/tasks/{task_id} endpoint in `backend/main.py` (get single task, return 404 if not found)
- [x] T019 [P] [US1] Implement PUT /api/tasks/{task_id} endpoint in `backend/main.py` (update task fields)
- [x] T020 [P] [US1] Implement DELETE /api/tasks/{task_id} endpoint in `backend/main.py` (delete task)
- [x] T021 [P] [US1] Implement PATCH /api/tasks/{task_id}/complete endpoint in `backend/main.py` (toggle completion)
- [x] T022 [US1] Implement user isolation: all task queries scope by `user_id` extracted from JWT
- [x] T023 [US1] Implement validation: title max 200 chars, description max 1000 chars in `backend/schemas.py`
- [x] T024 [US1] Implement error handling: return HTTP 404 for tasks not found or not owned; HTTP 422 for validation errors

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently.

---

## Phase 5: User Story 3 - CORS & Error Response Consistency (Priority: P2)

**Goal**: The backend accepts requests from the frontend origin and returns consistent JSON error responses.

**Independent Test**: A preflight OPTIONS request from `http://localhost:3000` returns correct CORS headers. All errors return `{ "detail": "..." }` format.

### Implementation for User Story 3

- [x] T025 [P] [US3] Configure CORS middleware in `backend/main.py` to allow `http://localhost:3000` with credentials
- [x] T026 [US3] Implement consistent error response format using FastAPI exception handlers in `backend/main.py`
- [x] T027 [US3] Add custom exception handlers for 401, 404, 422, 500 with uniform JSON structure

**Checkpoint**: All user stories should now be independently functional.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [x] T028 [P] Add `pip install` and startup instructions to `backend/README.md`
- [x] T029 Verify server starts: run `uvicorn main:app --port 8000` and confirm `/docs` loads
- [x] T030 Verify auth protection: call any endpoint without token and confirm 401

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Story 2 (Phase 3)**: Depends on Foundational completion - BLOCKS US1
- **User Story 1 (Phase 4)**: Depends on US2 auth middleware completion
- **User Story 3 (Phase 5)**: Depends on Foundational completion - can run in parallel with US2 and US1
- **Polish (Final Phase)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 2 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 1 (P1)**: Depends on US2 for auth middleware (all endpoints need it)
- **User Story 3 (P2)**: Can start after Foundational (Phase 2) - No dependencies on other stories

### Within Each User Story

- Models before services
- Services before endpoints
- Core implementation before error handling
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- All US1 endpoint creation tasks marked [P] can run in parallel (different HTTP methods)
- US3 (CORS) has no dependency on US2 or US1 — can be built in parallel

---

## Parallel Example: User Story 1

```bash
# Launch all endpoint creation tasks for US1 together:
Task: "Implement GET /api/tasks endpoint in backend/main.py"
Task: "Implement POST /api/tasks endpoint in backend/main.py"
Task: "Implement GET /api/tasks/{task_id} endpoint in backend/main.py"
Task: "Implement PUT /api/tasks/{task_id} endpoint in backend/main.py"
Task: "Implement DELETE /api/tasks/{task_id} endpoint in backend/main.py"
Task: "Implement PATCH /api/tasks/{task_id}/complete endpoint in backend/main.py"

# After endpoints are wired, add validation and error handling:
Task: "Implement user isolation: all task queries scope by user_id"
Task: "Implement validation: title max 200 chars, description max 1000 chars"
```

## Parallel Example: User Story 2

```bash
# All US2 tasks can run in parallel (different files):
Task: "Create JWT verification dependency at backend/auth.py"
Task: "Create FastAPI app entry point at backend/main.py with CORS"
```

---

## Implementation Strategy

### MVP First (User Story 2 + User Story 1)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: User Story 2 (JWT Auth)
4. Complete Phase 4: User Story 1 (Task CRUD)
5. **STOP and VALIDATE**: Run full task lifecycle via curl/Postman
6. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 2 (Auth) → API is protected
3. Add User Story 1 (Task CRUD) → Core functionality works
4. Add User Story 3 (CORS + Error handling) → Frontend integration ready
5. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 2 (JWT Auth — blocks US1)
   - Developer B: User Story 3 (CORS — no deps)
   - Developer A (after US2): User Story 1 (Task CRUD)
3. Stories complete and integrate independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- API endpoints follow contracts in `specs/001-fastapi-backend-auth/contracts/`
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: vague tasks, same file conflicts, cross-story dependencies that break independence
