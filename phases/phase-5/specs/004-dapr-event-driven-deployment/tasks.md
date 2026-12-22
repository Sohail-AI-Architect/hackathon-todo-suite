---

description: "Task list for Phase 5 - Advanced Event-Driven Architecture & Dapr Microservices Deployment"
---

# Tasks: Advanced Event-Driven Architecture & Dapr Microservices Deployment

**Input**: Design documents from `/specs/004-dapr-event-driven-deployment/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/events.md

**Tests**: Tests are included for the user stories because the Constitution (gate 3: Automated Validation) and plan.md's Testing section mandate pytest unit tests for the new worker/ws-sync/event code. Write them FIRST (red), then implement (green).

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- Backend code: `backend/`, `ws-sync/`, `workers/`
- Deploy config: `dapr/components/`, `helm/todo-app/`
- Frontend: `frontend/src/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [X] T001 Create `ws-sync/` service skeleton: `ws-sync/Dockerfile` (python:3.11-slim, uvicorn on 8080), `ws-sync/requirements.txt` (fastapi, uvicorn[standard], pyjwt, pydantic), `ws-sync/main.py` placeholder
- [X] T002 [P] Create `workers/` package skeleton: `workers/Dockerfile` (python:3.11-slim), `workers/requirements.txt` (dapr==1.15.0, psycopg2-binary, python-dotenv, pydantic), `workers/common/__init__.py`
- [X] T003 [P] Update `helm/todo-app/Chart.yaml` to version 2.0.0 and update description for the event-driven topology

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Dapr components, pubsub broker, and chart platform config that MUST exist before ANY user story can be deployed or verified

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T004 Write `dapr/components/pubsub.yaml` (type `pubsub.redis`, `redisHost: todo-app-redis:6379`, `redisPassword` via `secretKeyRef`, `enableTLS: "false"`, `concurrency: parallel`; strict dapr.io/v1alpha1, NO `spec.auth`)
- [X] T005 [P] Write `dapr/components/statestore.yaml` (type `state.postgresql` v1; metadata: `connectionString` via `secretKeyRef` → `todo-app-secret`/`NEON_DB_URL`, `schema: public`, `table: dapr_state`, `actorStateStore: "true"`; NO root `spec.auth` block)
- [X] T006 [P] Write `dapr/components/secretstores.yaml` (type `secretstores.kubernetes`, empty metadata)
- [X] T007 [P] Write `dapr/components/job-scheduler.yaml` (type `jobs.kubernetes`, name `job-scheduler`)
- [X] T008 Create `helm/todo-app/templates/dapr-components.yaml` rendering the same 4 components above, gated by `.Values.dapr.components.enabled` (idempotent with `kubectl apply`)
- [X] T009 Create `helm/todo-app/templates/deployment-redis.yaml` + `service-redis.yaml` (single replica `redis:7-alpine`, port 6379, ClusterIP `todo-app-redis`, `REDIS_PASSWORD` from Secret, appendonly)
- [X] T010 Extend `helm/todo-app/values.yaml` with `dapr` (components.enabled), `image.wsSync`/`image.worker`/`image.redis`, `wsSync`/`audit`/`notification`/`recurring` (replicas 2, port 8080 for wsSync, resources), `redis.port`, `config.wsUrl`, `secret.redisPassword`
- [X] T011 Extend `helm/todo-app/values-dev.yaml` with the full environment configuration (all worker/wsSync sections, resources, `config`, `secret.redisPassword`, `ingress.enabled: false`, `autoscaling.enabled: false`)
- [X] T012 Extend `helm/todo-app/templates/secret.yaml` (add `REDIS_PASSWORD`) and `helm/todo-app/templates/configmap.yaml` (add `WS_URL`, `WORKER_LOG_LEVEL`)

### Cross-Cutting Constitution Tasks (MUST be included in every feature)

Based on Phase II Multi-User Todo Constitution v1.0.0:

- [X] T013 [P] User Isolation foundation: define `user_id` in the shared event schema (`workers/common/events.py`) so every consumer is keyed by the owning user (UI-001 per data-model.md)
- [X] T014 [P] API Contract Compliance foundation: confirm the topic name (`tasks`), event `type` values, and ws-sync routes match `contracts/events.md` (AC-001)
- [X] T015 [P] Type Safety foundation: create `workers/common/events.py` `TaskEvent` Pydantic model (strict validation on receipt, AC-003)
- [X] T016 [P] Automated Validation setup: create test directories `backend/tests/` (extend), `workers/tests/__init__.py`, `ws-sync/tests/__init__.py`

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Supporting work happens automatically after a task changes (Priority: P1) 🎯 MVP

**Goal**: Backend publishes `task.created/updated/completed/deleted` CloudEvents; `audit-worker`, `notification-worker`, and `ws-sync` consume them automatically — no direct coupling.

**Independent Test**: Unit-level (no cluster): backend `test_events.py`, worker `test_audit_worker.py`/`test_notification_worker.py`, and ws-sync `test_main.py` all pass — a published `TaskEvent` produces an audit row, a notification row, and a ws broadcast. Deployed acceptance (create/update a task → audit + notification + browser receives real-time update) runs once US2 has deployed the topology.

### Tests for User Story 1 ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T017 [P] [US1] Write unit test for `backend/events.py` CloudEvent envelope (type/id/source/data fields, non-fatal publish) in `backend/tests/test_events.py`
- [X] T018 [P] [US1] Write unit test for audit_worker insert (audit_events row from a `TaskEvent`) in `workers/tests/test_audit_worker.py`
- [X] T019 [P] [US1] Write unit test for notification_worker dedupe (`UNIQUE(task_id, action)` guard) in `workers/tests/test_notification_worker.py`
- [X] T020 [P] [US1] Write unit test for ws-sync (`/dapr/subscribe`, JWT auth on `/ws`, broadcast only to owning user) in `ws-sync/tests/test_main.py`

### Implementation for User Story 1

- [X] T021 [US1] Add Dapr annotations to `helm/todo-app/templates/deployment-backend.yaml`: `dapr.io/enabled: "true"`, `dapr.io/app-id: "todo-backend"`, `dapr.io/app-port: "8000"`
- [X] T022 [US1] Create `backend/events.py` (CloudEvent publish helper to `http://localhost:3500/v1.0/publish/pubsub/tasks`, non-fatal on Dapr absence)
- [X] T023 [US1] Wire publish hooks into `backend/main.py` after create/update/complete/delete commits
- [X] T024 [P] [US1] Create `workers/common/events.py` (`TaskEvent` Pydantic model, `TOPIC = "tasks"`, event type constants)
- [X] T025 [P] [US1] Create `workers/common/db.py` (psycopg2 connection factory from `DATABASE_URL`/`NEON_DB_URL`)
- [X] T026 [P] [US1] Extend `backend/models.py` (AuditEvent, Notification SQLModel tables) and `backend/database.py` `run_migrations()` (idempotent CREATE TABLE for `audit_events`, `notifications`)
- [X] T027 [US1] Implement `workers/audit_worker/main.py` (Dapr gRPC subscribe to `tasks`, insert audit_events row, ack)
- [X] T028 [P] [US1] Implement `workers/notification_worker/main.py` (Dapr gRPC subscribe, insert notification on `task.updated`/`task.completed`, idempotent)
- [X] T029 [P] [US1] Implement `ws-sync/main.py` (FastAPI: `GET /health`, `GET /dapr/subscribe`, `POST /tasks` broadcast, `WS /ws` with JWT → `user_id`)
- [X] T030 [P] [US1] Create `helm/todo-app/templates/deployment-ws-sync.yaml` (`dapr.io/app-port: "8080"`, probes on `/health`) + `helm/todo-app/templates/service-ws-sync.yaml`
- [X] T031 [P] [US1] Create `helm/todo-app/templates/deployment-audit.yaml` (pod label `app: todo-audit`, `dapr.io/app-id: "audit-worker"`, NO `dapr.io/app-port`)
- [X] T032 [US1] Create `helm/todo-app/templates/deployment-notification.yaml` (pod label `app: todo-notification`, `dapr.io/app-id: "notification-worker"`, NO `dapr.io/app-port`)
- [X] T033 [US1] Frontend real-time sync: `frontend/src/lib/ws.ts` `useTaskSync()` hook, `frontend/src/lib/types.ts` `SyncMessage` type, `frontend/Dockerfile` `NEXT_PUBLIC_WS_URL` build arg, wire hook into `frontend/src/app/dashboard/page.tsx`

**Checkpoint**: At this point, User Story 1 code should be functional and unit-testable independently

---

## Phase 4: User Story 2 - The whole event-driven system deploys and stays healthy with one command (Priority: P2)

**Goal**: Complete the deployment platform (frontend annotation, no worker app-port leaks, Redis + components applied) so one command installs everything to `2/2` Ready (frontend `1/1`) with all 4 Dapr components Active and zero crash loops.

**Independent Test**: `helm lint` + `helm template` render-check, then the quickstart pipeline — one command installs the full topology; `kubectl get pods` shows all `2/2` (frontend `1/1`); `kubectl get components.dapr.io -n todo-app` lists all 4 as Active; event-flow smoke test passes.

### Implementation for User Story 2

- [X] T034 [US2] Add Dapr annotations to `helm/todo-app/templates/deployment-frontend.yaml`: `dapr.io/enabled: "true"`, `dapr.io/app-id: "todo-frontend"`, NO `dapr.io/app-port`
- [X] T035 [P] [US2] Confirm `helm/todo-app/templates/hpa.yaml` and `helm/todo-app/templates/ingress.yaml` target only the backend (no worker/ws-sync scaling or routing)
- [X] T036 [P] [US2] Verify `helm/todo-app/templates/migration-job.yaml` runs the extended `run_migrations()` (audit_events/notifications created idempotently)
- [X] T037 [US2] Render-verify the annotation matrix via `helm template`: backend `"8000"`, ws-sync `"8080"`, frontend + all three workers have NO `dapr.io/app-port`
- [X] T038 [US2] Run the install pipeline: `dapr init -k`; `kubectl apply -f dapr/components/ -n todo-app`; `helm upgrade --install todo-app ./helm/todo-app -n todo-app --create-namespace -f ./helm/todo-app/values-dev.yaml`; `kubectl rollout restart deployment -n todo-app`
- [ ] T039 [US2] Verify all deployments reach Ready: backend/ws-sync/audit/notification `2/2`, frontend `1/1`, zero crash loops (`kubectl get pods -n todo-app -w`)
- [ ] T040 [P] [US2] Verify `kubectl get components.dapr.io -n todo-app` lists all 4 components as Active
- [ ] T041 [US2] End-to-end event smoke test: create/update/complete a task in the UI → audit row in `audit_events`, notification row in `notifications`, connected browser receives the ws-sync broadcast

**Checkpoint**: At this point, User Stories 1 AND 2 should both work — the deployed system processes events with all services healthy

---

## Phase 5: User Story 3 - Recurring tasks run on schedule without human intervention (Priority: P3)

**Goal**: `recurring-worker` auto-creates the next instance of `daily`/`weekly`/`monthly` tasks on schedule (statestore-backed scheduler loop + Dapr Jobs API), without an app-port.

**Independent Test**: Unit-level: `test_scheduler.py` verifies interval computation and `next_run` advance. Deployed: create a task with recurrence `Daily` and observe a new task instance created within 1 minute (`kubectl logs deploy/todo-app-recurring -n todo-app`).

### Tests for User Story 3 ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T042 [P] [US3] Write unit test for recurrence interval computation (daily/weekly/monthly → next_run) in `workers/tests/test_scheduler.py`

### Implementation for User Story 3

- [X] T043 [P] [US3] Create `workers/recurring_worker/scheduler.py` (interval computation, `next_run` advance, statestore etag-guarded compare-and-set)
- [X] T044 [US3] Implement `workers/recurring_worker/main.py` (gRPC subscribe for recurrence events, 60 s loop over `recurring:<task_id>` statestore keys, Dapr Jobs API `schedule_job`, insert new Task row preserving owner `user_id`, publish `task.created`)
- [X] T045 [US3] Create `helm/todo-app/templates/deployment-recurring.yaml` (pod label `app: todo-recurring`, `dapr.io/app-id: "recurring-worker"`, NO `dapr.io/app-port`)
- [ ] T046 [US3] Deployed verification: recurring task creates its next instance within 1 minute of schedule (SC-004), with no duplicate instances

**Checkpoint**: All user stories should now be independently functional

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [X] T047 [P] Write `docs/EVENT_DRIVEN.md` documenting the topology (6 services, sidecars, 4 components) and the event flow
- [X] T048 [P] User Isolation audit (UI-001..003): verify `audit_events`/`notifications` rows are keyed by `user_id` and ws-sync broadcasts only to the owning user's sessions
- [X] T049 [P] API Contract compliance audit (AC-001..003): verify `contracts/events.md` envelope, topic, types, and ws-sync routes match the implementation
- [X] T050 [P] Type safety audit: Pydantic validation on all event payloads; frontend `tsc --noEmit` passes with strict mode
- [X] T051 Run quality gates: backend `pytest` + ruff + mypy; frontend `vitest` + `tsc --noEmit`; `helm lint ./helm/todo-app`
- [ ] T052 [P] Full `quickstart.md` end-to-end validation (clean install → 2/2 + 4 Active → cleanup)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3+)**: All depend on Foundational phase completion
  - US1 (P1) code + unit tests are independent of US2/US3 and are the MVP
  - US1's **deployed acceptance** runs after US2 deploys the topology
  - US3 (P3) reuses US1's shared event contract (`workers/common/events.py`, `backend/events.py`) and deploys after US2
- **Polish (Final Phase)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P2)**: Can start after Foundational (Phase 2) - wires/deploys US1's components; independently verifiable (2/2 + 4 Active)
- **User Story 3 (P3)**: Depends on US1's shared event contract; deployed after US2's topology exists

### Within Each User Story

- Tests MUST be written and FAIL before implementation
- Shared models/contracts before services
- Services before endpoints/deployments
- Core implementation before integration
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational completes, US1 (code+tests) can run in parallel with US2 platform prep
- All tests within a story marked [P] can run in parallel
- Worker/ws-sync implementations marked [P] run in parallel (different directories)
- Deployment templates marked [P] run in parallel (different files)

---

## Parallel Example: User Story 1

```bash
# Launch all tests for User Story 1 together:
Task: "Write unit test for backend/events.py in backend/tests/test_events.py"
Task: "Write unit test for audit_worker in workers/tests/test_audit_worker.py"
Task: "Write unit test for notification_worker in workers/tests/test_notification_worker.py"
Task: "Write unit test for ws-sync in ws-sync/tests/test_main.py"

# Launch worker implementations together (different directories):
Task: "Implement workers/audit_worker/main.py"
Task: "Implement workers/notification_worker/main.py"
Task: "Implement ws-sync/main.py"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1 (event pipeline code + unit tests)
4. **STOP and VALIDATE**: run backend/worker/ws-sync pytest suites independently
5. Deploy via Phase 4 to demo end-to-end if ready

### Incremental Delivery

1. Complete Setup + Foundational → Dapr components + chart platform ready
2. Add User Story 1 → event-driven processing code verified by unit tests → deploy (MVP!)
3. Add User Story 2 → one-command healthy deployment verified (2/2 + 4 Active)
4. Add User Story 3 → recurring tasks verified (next instance within 1 minute)
5. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1 (publisher + ws-sync)
   - Developer B: User Story 1 (audit + notification workers)
   - Developer C: User Story 2 platform prep (frontend annotation, pipeline verification)
3. Stories integrate independently; US3 starts after US1 contract lands

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story is independently completable and testable
- Verify tests fail before implementing
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- **STRICT RULE reminder**: worker deployment templates (`deployment-audit.yaml`, `deployment-notification.yaml`, `deployment-recurring.yaml`) MUST NOT contain `dapr.io/app-port`; only backend (8000) and ws-sync (8080) declare it
- **job-scheduler correction (implementation)**: the Dapr Jobs API is built into the Scheduler service and has no Component CRD; `job-scheduler` is implemented as `lock.postgresql` (recurring-worker cross-replica guard). T007/T044 text referencing `jobs.kubernetes`/`schedule_job` is superseded by research.md §5/§7.
- Avoid: vague tasks, same file conflicts, cross-story dependencies that break independence
