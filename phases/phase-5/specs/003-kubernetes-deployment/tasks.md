---

description: "Task list for Local Kubernetes Deployment of the Todo AI Chatbot"
---

# Tasks: Local Kubernetes Deployment

**Input**: Design documents from `/specs/003-kubernetes-deployment/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: No test tasks are included â€” none were requested in the feature specification. Verification is performed via operational checks (`helm lint`, `helm template`, `kubectl` status, end-to-end browser testing) defined as tasks within each user story phase.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Web app**: `backend/`, `frontend/` at repository root
- **Deployment**: `helm/todo-app/`, `006-phase-4-kubernetes/`, `docs/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Environment prerequisites and project initialization

- [X] T001 Create deployment directory structure per plan.md: `helm/todo-app/templates/`, `006-phase-4-kubernetes/`, `docs/`
- [X] T002 [P] Verify Docker Desktop, Minikube, kubectl, and Helm v3 are installed and report versions (`docker --version`, `minikube version`, `kubectl version --client`, `helm version`)
- [ ] T003 Start Minikube local cluster (`minikube start --driver=docker`)
- [ ] T004 Enable Minikube addons required later (`minikube addons enable metrics-server`, `minikube addons enable ingress`)

**Checkpoint**: Toolchain verified and cluster running.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Image definitions, app-config wiring, and chart skeleton that MUST be complete before ANY user story can be implemented.

**âš ï¸ CRITICAL**: No user story work can begin until this phase is complete

- [X] T005 Create optimized `backend/Dockerfile` (python:3.11-slim, install `backend/requirements.txt`, expose port 8000, run `uvicorn main:app --host 0.0.0.0 --port 8000`)
- [X] T006 [P] Create `backend/.dockerignore` (exclude `venv/`, `__pycache__/`, `.env`, `*.log`, `tests/`)
- [X] T007 [P] Create optimized `frontend/Dockerfile` (node:18-alpine multi-stage: deps â†’ build â†’ standalone serve, accept `NEXT_PUBLIC_API_BASE_URL` build ARG, expose port 3000)
- [X] T008 [P] Create `frontend/.dockerignore` (exclude `node_modules/`, `.next/`, `build/`, `tsconfig.tsbuildinfo`)
- [X] T009 [P] Update `backend/main.py` to read comma-separated `CORS_ORIGINS` from env, defaulting to `http://localhost:3000`
- [X] T010 [P] Update `frontend/src/lib/api.ts` to prefer `NEXT_PUBLIC_API_BASE_URL`, falling back to `NEXT_PUBLIC_API_URL`, then `http://localhost:8000`
- [X] T011 Create `helm/todo-app/Chart.yaml` (name `todo-app`, version `1.0.0`, appVersion `v1`, description/type)
- [X] T012 [P] Create `helm/todo-app/values.yaml` (defaults: image repo/tag `todo-backend:v1`/`todo-frontend:v1`, pullPolicy `IfNotPresent`, backend 2 replicas, frontend 1 replica, service types, resource requests/limits, HPA bounds, config block, empty secret block)
- [X] T013 Create `helm/todo-app/templates/namespace.yaml` (namespace `todo-app`)
- [X] T014 [P] Create `helm/todo-app/templates/configmap.yaml` (keys `DATABASE_PORT`, `CORS_ORIGINS`, `LOG_LEVEL` sourced from `.Values.config`)
- [X] T015 [P] Create `helm/todo-app/templates/secret.yaml` (base64 keys `DATABASE_URL`, `GROQ_API_KEY`, `OPENAI_API_KEY`, `BETTER_AUTH_SECRET` via `b64enc` from `.Values.secret`)
- [X] T016 [P] Create static reference manifests `006-phase-4-kubernetes/namespace.yaml`, `006-phase-4-kubernetes/configmap.yaml`, `006-phase-4-kubernetes/secret.yaml`

### Cross-Cutting Constitution Tasks

- [X] T017 [P] User Isolation: Confirm no new data endpoints are introduced; existing `user_id`-scoped endpoints (tasks, conversations, chat) deploy unchanged
- [X] T018 [P] API Contract Compliance: Validate chart templates match the probe/service/ingress contract in `specs/003-kubernetes-deployment/contracts/deployment.md` (`GET /health`, ports 8000/3000, `/api` routing)
- [X] T019 [P] Type Safety: Confirm the only code changes (T009, T010) preserve strict TypeScript and Pydantic validation
- [X] T020 [P] Automated Validation: Add `helm lint ./helm/todo-app` and `helm template ./helm/todo-app` render checks to the implementation workflow

**Checkpoint**: Foundation ready â€” user story implementation can now begin.

---

## Phase 3: User Story 1 - Developer deploys the entire app locally with one command (Priority: P1) ðŸŽ¯ MVP

**Goal**: A developer installs the full application (UI + service layer + configuration) into the local cluster with one documented command and opens it in a browser.

**Independent Test**: On a clean local environment with the cluster running, run the documented install command â†’ all components healthy, chatbot UI loads, create a task via text and voice, assistant replies in English and Urdu, and tasks/conversations persist after a restart.

### Implementation for User Story 1

- [X] T021 [US1] Create `helm/todo-app/templates/deployment-backend.yaml` (2 replicas, container port 8000, liveness+readiness probes on `GET /health`, resource requests/limits, env from ConfigMap + Secret including `NEON_DB_URL` from Secret key `DATABASE_URL`)
- [X] T022 [P] [US1] Create `helm/todo-app/templates/deployment-frontend.yaml` (1 replica, container port 3000, probes, env from ConfigMap)
- [X] T023 [US1] Create `helm/todo-app/templates/service-backend.yaml` (ClusterIP, port 8000 â†’ target 8000, selector matching backend pods)
- [X] T024 [P] [US1] Create `helm/todo-app/templates/service-frontend.yaml` (NodePort, port 3000 â†’ target 3000, selector matching frontend pods)
- [X] T025 [P] [US1] Create `helm/todo-app/templates/ingress.yaml` (`/api` â†’ backend :8000, `/` â†’ frontend :3000, gated by `.Values.ingress.enabled`)
- [X] T026 [P] [US1] Create `helm/todo-app/templates/migration-job.yaml` (Job running the backend image executing idempotent `run_migrations()`)
- [ ] T027 [US1] Build backend image (`docker build -t todo-backend:v1 -f backend/Dockerfile backend/`) and confirm it builds cleanly
- [ ] T028 [P] [US1] Build frontend image (`docker build -t todo-frontend:v1 --build-arg NEXT_PUBLIC_API_BASE_URL=http://<backend-nodeport-url> -f frontend/Dockerfile frontend/`) and confirm it builds cleanly
- [ ] T029 [US1] Load images into Minikube (`minikube image load todo-backend:v1 todo-frontend:v1`)
- [X] T030 [US1] Write `docs/LOCAL_DEPLOYMENT.md`: prerequisites, `minikube start`, docker context/`minikube docker-env`, build + `minikube image load`, `helm lint`, `helm install todo-app ./helm/todo-app -n todo-app --create-namespace`, verification (`kubectl get all`, `helm status`), browser access via `minikube service todo-app-frontend -n todo-app`, troubleshooting
- [ ] T031 [US1] Run `helm lint ./helm/todo-app` and `helm install todo-app ./helm/todo-app -n todo-app --create-namespace` with secret values provided; confirm release deploys
- [ ] T032 [US1] Verify deployment: `kubectl get all -n todo-app` shows backend 2/2 Ready and frontend 1/1 Ready; `minikube service todo-app-frontend -n todo-app` opens the UI
- [ ] T033 [US1] End-to-end verification: sign in, create tasks via chatbot in English and Urdu, test voice (mic) input via `kubectl port-forward svc/todo-app-frontend 3000:3000 -n todo-app` â†’ `http://localhost:3000`, restart deployment, confirm tasks/conversations persist

**Checkpoint**: User Story 1 fully functional â€” single-command install, UI reachable, AI assistant works, data persists. (MVP)

---

## Phase 4: User Story 2 - Operator deploys the same package to different environments (Priority: P2)

**Goal**: The same chart deploys to development and production-like environments using only environment-specific configuration; secrets stay out of code and environments never leak into each other.

**Independent Test**: Deploy with the dev override, then the prod override; confirm environment-specific settings apply, dev settings do not appear in prod (and vice versa), and no secret appears in plain text or logs.

### Implementation for User Story 2

- [X] T034 [US2] Create `helm/todo-app/values-dev.yaml` (reduced resources, `LOG_LEVEL: DEBUG`, dev database URL, ingress disabled)
- [X] T035 [P] [US2] Create `helm/todo-app/values-prod.yaml` (3 backend replicas, `LOG_LEVEL: INFO`, ingress enabled, prod database URL, higher resource limits)
- [ ] T036 [US2] Verify render: `helm template todo-app ./helm/todo-app -f helm/todo-app/values-dev.yaml` and `-f helm/todo-app/values-prod.yaml` produce correct, distinct ConfigMaps/Secrets/Deployments
- [X] T037 [US2] Document the environment-override workflow (using `-f values-dev.yaml` / `values-prod.yaml`) in `docs/LOCAL_DEPLOYMENT.md`
- [X] T038 [US2] Verify no cross-environment leakage and no plain-text secrets in rendered manifests or application logs

**Checkpoint**: User Stories 1 AND 2 both work â€” the same package deploys to dev and prod with only settings differing.

---

## Phase 5: User Story 3 - Operator relies on automatic recovery and scaling (Priority: P3)

**Goal**: Failed component instances restart automatically; capacity grows and shrinks automatically with load within configured bounds.

**Independent Test**: Terminate a running backend pod â†’ system restarts it automatically within 60s; generate sustained load â†’ additional instances added up to the maximum; drop load â†’ instances scale back to the minimum.

### Implementation for User Story 3

- [X] T039 [US3] Create `helm/todo-app/templates/hpa.yaml` (backend, average CPU target 70%, `minReplicas` 1 / `maxReplicas` 5, all from `.Values.autoscaling`)
- [ ] T040 [P] [US3] Confirm `metrics-server` addon is enabled so HPA metrics are available
- [ ] T041 [US3] Verify self-healing: `kubectl delete pod` a backend pod in namespace `todo-app` â†’ Deployment recreates it and it becomes Ready within 60s
- [ ] T042 [P] [US3] Verify autoscaling: generate sustained CPU load â†’ `kubectl get hpa -n todo-app` shows replica count increasing toward max; remove load â†’ scales back to min
- [X] T043 [P] [US3] Document AIOps commands in `docs/LOCAL_DEPLOYMENT.md`: `kubectl-ai "deploy todo frontend with 2 replicas in namespace todo-app"`, `kagent "analyze cluster health and resource consumption"`
- [ ] T044 [P] [US3] Run `kagent` cluster health / resource analysis and confirm no failing pods; reconcile any findings

**Checkpoint**: All user stories independently functional â€” deployment self-heals and scales.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T045 [P] Enable `ingress` addon and verify `/api` routes to backend and `/` routes to frontend through the ingress controller
- [ ] T046 [P] Run `specs/003-kubernetes-deployment/quickstart.md` end-to-end and fix any gaps found
- [X] T047 [P] Secret hygiene review: confirm no plain-text credentials in the repository, rendered manifests, or logs; confirm `.dockerignore` excludes `.env` files
- [X] T048 [P] Update project docs (`AGENTS.md`, `docs/LOCAL_DEPLOYMENT.md`) with final chart paths, commands, and addon requirements

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Story 1 (P1)**: Depends on Foundational (Dockerfiles, wiring, chart skeleton, ConfigMap/Secret templates)
- **User Story 2 (P2)**: Depends on Foundational (values.yaml + ConfigMap/Secret templates)
- **User Story 3 (P3)**: Depends on Foundational + US1 (deployments with probes)
- **Polish (Final Phase)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: After Foundational â€” no dependencies on other stories
- **User Story 2 (P2)**: After Foundational â€” independently testable (same chart, new override files)
- **User Story 3 (P3)**: After Foundational + US1 â€” independently testable (HPA + operational verification)

### Within Each User Story

- Chart templates before builds/installs
- Backend/frontend templates and services written in parallel, then wired together
- Install and verify before end-to-end testing

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] (Dockerfiles, .dockerignore, wiring, chart templates) can run in parallel within Phase 2
- Within US1: deployment-backend and deployment-frontend in parallel; services, ingress, migration-job in parallel; image builds in parallel
- Within US3: metrics-server check, scaling verification, and AIOps documentation in parallel
- Different user stories can be worked on in parallel by different team members once Foundational completes

---

## Parallel Example: User Story 1

```bash
# Launch chart template creation together:
Task: "Create helm/todo-app/templates/deployment-backend.yaml"
Task: "Create helm/todo-app/templates/deployment-frontend.yaml"
Task: "Create helm/todo-app/templates/service-frontend.yaml"
Task: "Create helm/todo-app/templates/ingress.yaml"

# Launch image builds together:
Task: "Build backend image (docker build -t todo-backend:v1)"
Task: "Build frontend image (docker build -t todo-frontend:v1)"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (cluster running)
2. Complete Phase 2: Foundational (Dockerfiles, wiring, chart skeleton) â€” CRITICAL, blocks all stories
3. Complete Phase 3: User Story 1 (one-command deploy + browser verification)
4. **STOP and VALIDATE**: Run T031â€“T033 â€” full deploy, UI, AI assistant, persistence
5. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational â†’ Foundation ready
2. Add User Story 1 â†’ one-command local deploy (MVP)
3. Add User Story 2 â†’ env-specific dev/prod overrides
4. Add User Story 3 â†’ self-healing + autoscaling
5. Polish â†’ ingress routing, quickstart validation, secret hygiene

### Parallel Team Strategy

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1
   - Developer B: User Story 2
   - Developer C: User Story 3
3. Stories complete and integrate independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story is independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: vague tasks, same-file conflicts, cross-story dependencies that break independence
