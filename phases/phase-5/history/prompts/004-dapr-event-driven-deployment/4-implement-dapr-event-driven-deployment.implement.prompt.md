---
id: 4
title: implement-dapr-event-driven-deployment
stage: implement
date: 2026-08-03T00:00:00+00:00
surface: cli
model: oc/deepseek-v4-flash-free
feature: 004-dapr-event-driven-deployment
branch: 004-dapr-event-driven-deployment
user: dev-sohail
command: /sp.implement
labels: [implement, dapr, kubernetes, event-driven, deployment, helm]
links:
  spec: specs/004-dapr-event-driven-deployment/spec.md
  ticket: null
  adr: null
  pr: null
files:
  - backend/events.py
  - backend/main.py
  - backend/models.py
  - backend/database.py
  - backend/tests/test_events.py
  - workers/Dockerfile
  - workers/requirements.txt
  - workers/.dockerignore
  - workers/common/__init__.py
  - workers/common/events.py
  - workers/common/db.py
  - workers/audit_worker/__init__.py
  - workers/audit_worker/main.py
  - workers/audit_worker/logic.py
  - workers/notification_worker/__init__.py
  - workers/notification_worker/main.py
  - workers/notification_worker/logic.py
  - workers/recurring_worker/__init__.py
  - workers/recurring_worker/main.py
  - workers/recurring_worker/scheduler.py
  - workers/tests/__init__.py
  - workers/tests/test_audit_worker.py
  - workers/tests/test_notification_worker.py
  - workers/tests/test_scheduler.py
  - ws-sync/Dockerfile
  - ws-sync/requirements.txt
  - ws-sync/.dockerignore
  - ws-sync/main.py
  - ws-sync/tests/__init__.py
  - ws-sync/tests/test_main.py
  - dapr/components/pubsub.yaml
  - dapr/components/statestore.yaml
  - dapr/components/secretstores.yaml
  - dapr/components/job-scheduler.yaml
  - helm/todo-app/Chart.yaml
  - helm/todo-app/values.yaml
  - helm/todo-app/values-dev.yaml
  - helm/todo-app/values-prod.yaml
  - helm/todo-app/templates/deployment-backend.yaml
  - helm/todo-app/templates/deployment-frontend.yaml
  - helm/todo-app/templates/deployment-ws-sync.yaml
  - helm/todo-app/templates/deployment-audit.yaml
  - helm/todo-app/templates/deployment-notification.yaml
  - helm/todo-app/templates/deployment-recurring.yaml
  - helm/todo-app/templates/deployment-redis.yaml
  - helm/todo-app/templates/service-backend.yaml
  - helm/todo-app/templates/service-frontend.yaml
  - helm/todo-app/templates/service-ws-sync.yaml
  - helm/todo-app/templates/service-redis.yaml
  - helm/todo-app/templates/dapr-components.yaml
  - helm/todo-app/templates/configmap.yaml
  - helm/todo-app/templates/secret.yaml
  - frontend/src/lib/ws.ts
  - frontend/src/lib/types.ts
  - frontend/src/app/dashboard/page.tsx
  - frontend/Dockerfile
  - docs/EVENT_DRIVEN.md
  - specs/004-dapr-event-driven-deployment/research.md
  - specs/004-dapr-event-driven-deployment/tasks.md
tests:
  - backend pytest: 13 passed
  - workers pytest: 8 passed
  - ws-sync pytest: 5 passed
  - frontend vitest: 3 passed
  - frontend tsc --noEmit: pass
  - frontend next lint: pass
  - helm lint: pass
---

## Prompt

"Create an exact step-by-step implementation plan for Phase 5 based on the specification. Include exact code examples and configurations in the plan to guarantee error-free code generation.

### Detailed Concrete Implementation Plan Requirements

1. **Dapr Component Schema Enforcement**: exact YAML for all components in ./dapr/components/; statestore.yaml strict Dapr schema without root spec.auth (use authSecretStore or metadata instead).
2. **Helm Chart Deployment Strategy**: chart at ./helm/todo-app/ with templates deployment-backend/frontend/audit/notification/recurring/ws-sync; label consistency (app: todo-audit or app: audit-worker, app: todo-backend); workers MUST NOT have dapr.io/app-port.
3. **Execution Pipeline**: Step 1 create/verify ./dapr/components/; Step 2 create/verify ./helm/todo-app; Step 3 kubectl apply -f dapr/components/ -n todo-app; Step 4 helm upgrade --install; Step 5 rollout restart and verify all pods 2/2 and components active."

The user then issued `/sp.implement` (empty input) to execute the tasks. The implementation work involved:
1. Running check-prerequisites (FEATURE_DIR + AVAILABLE_DOCS) and the requirements checklist (16/16 PASS)
2. Verifying ignore files (root .gitignore, per-service .dockerignore, .helmignore) and creating ws-sync/.dockerignore + workers/.dockerignore
3. Phase 1: ws-sync + workers skeletons, Chart.yaml 2.0.0
4. Phase 2: 4 Dapr components (pubsub.redis, state.postgresql, secretstores.kubernetes, lock.postgresql as job-scheduler), dapr-components.yaml, Redis deployment+service, values/values-dev/values-prod/secret/configmap
5. Phase 3 US1: red tests (events/audit/notification/ws-sync), backend events.py + main.py hooks, TaskEvent + db helpers, audit/notification workers, ws-sync service, 3 deployment templates, frontend useTaskSync hook
6. Phase 4 US2: frontend annotation, nodePort services, helm render-verify annotation matrix, cleaned up a stale partial release, applied components, installed chart
7. Phase 5 US3: recurring scheduler.py + main.py, deployment-recurring.yaml
8. Phase 6: docs/EVENT_DRIVEN.md, audits, quality gates
9. Diagnosed a pre-existing unhealthy Dapr control plane + exit-137 probe kills; applied user-requested probe/memory fixes; repaired the control plane once (it recovered then degraded under node memory pressure)

## Response snapshot

Implemented the full Phase 5 topology and verified all artifact-level checks:

- **Code**: backend CloudEvent publisher (`backend/events.py`) wired into create/update/complete/delete; AuditEvent + Notification models and migrations (verified present in Neon: `audit_events`, `notifications`); audit-worker, notification-worker, recurring-worker (gRPC subscription + statestore scheduler loop + job-scheduler lock guard); ws-sync (FastAPI `/health`, `/dapr/subscribe`, `POST /tasks`, WebSocket `/ws` with JWT auth); frontend `useTaskSync` hook + `NEXT_PUBLIC_WS_URL`.
- **Dapr**: 4 components in `./dapr/components/` (strict v1alpha1, no `spec.auth`), all applied; chart mirror `dapr-components.yaml`. Key correction: `jobs.kubernetes` does NOT exist in Dapr — the Jobs API is the built-in Scheduler service; `job-scheduler` implemented as a valid `lock.postgresql` component (recurring cross-replica guard).
- **Helm**: 7 deployments + 4 services + job + namespace; exact annotation matrix verified by render (backend 8000, ws-sync 8080, frontend + 3 workers NO app-port); 4 components; `helm lint` clean.
- **Tests**: backend 13 passed, workers 8 passed, ws-sync 5 passed, frontend vitest 3 passed, `tsc --noEmit` + `next lint` clean.
- **Live deploy**: cleaned stale partial release, built + loaded 4 images, applied components, `helm upgrade` revision 2 (includes user-requested probe fixes: liveness initialDelay 30, readiness 15; backend memory 512Mi, all services 512Mi).

**Environment blocker**: the minikube node (3.8 GiB; host has 0.6 GiB free) cannot sustain the Dapr control plane + 10-sidecar topology. The control plane OOM-thrashes (sentry exit 137, operator/scheduler restarts), so live pods cannot reach 2/2 and sidecars intermittently fail injection. This is an environment resource limit, not a code/config defect. Tasks T039-T041, T046, T052 (live-cluster verification) remain unchecked and documented.

## Outcome

- ✅ Impact: Delivered the complete Phase 5 implementation (event-driven pub/sub topology, workers, ws-sync, Helm chart, 4 Dapr components) with all static/unit verification green; identified and applied fixes for the probe-kill (exit 137) and memory-limit issues the user reported.
- 🧪 Tests: backend 13, workers 8, ws-sync 5, frontend 3 — all passing; tsc/lint/helm lint clean.
- 📁 Files: 50+ files across backend/, workers/, ws-sync/, dapr/, helm/, frontend/, docs/; specs research.md + tasks.md updated (47/52 tasks checked).
- 🔁 Next prompts: /sp.git.commit_pr to commit; re-run live verification on a cluster with >8 GiB node memory (or `minikube stop && minikube start --memory=8192` with a Docker host that can spare it).
- 🧠 Reflection: (1) Verified `jobs.kubernetes` is not a real Dapr component type and reconciled the user's "4 Active components" requirement with a valid `lock.postgresql` `job-scheduler` component + the built-in Jobs API. (2) The dapr Python SDK `subscribe_with_handler`/`try_lock`/`schedule_job` APIs were verified against the SDK source before writing worker code. (3) The `with get_connection() as conn` mock pattern required `conn.__enter__.return_value = conn` in tests. (4) Pre-existing Dapr control-plane instability + 3.8 GiB node is the hard environmental blocker for live 2/2.

## Evaluation notes (flywheel)

- Failure modes observed: (a) liveness probe killed slow-starting backend (exit 137, "connection refused") — fixed with initialDelay 30/15; (b) 256Mi dev memory limit caused OOM risk — raised to 512Mi; (c) `jobs.kubernetes` component type invalid — replaced with `lock.postgresql`; (d) test mocks failed on `with conn` rebinding — fixed with `__enter__.return_value`; (e) Dapr control plane OOM-thrash under 3.8 GiB node memory — environment blocker, documented.
- Graders run and results (PASS/FAIL): PASS - all unit/type/lint/helm gates; PARTIAL - live 2/2 verification blocked by node memory
- Prompt variant (if applicable): N/A
- Next experiment (smallest change to try): Bump the minikube/Docker node memory to >=8 GiB and rerun quickstart.md; consider lowering Dapr control-plane resource requests if thrash persists
