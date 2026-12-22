---
id: 2
title: create-dapr-event-driven-deployment-plan
stage: plan
date: 2026-08-03T00:00:00+00:00
surface: cli
model: oc/deepseek-v4-flash-free
feature: 004-dapr-event-driven-deployment
branch: 004-dapr-event-driven-deployment
user: dev-sohail
command: /sp.plan "Create an exact step-by-step implementation plan for Phase 5 based on the specification. Include exact code examples and configurations in the plan to guarantee error-free code generation."
labels: [plan, dapr, kubernetes, event-driven, deployment, helm]
links:
  spec: specs/004-dapr-event-driven-deployment/spec.md
  ticket: null
  adr: null
  pr: null
files:
  - specs/004-dapr-event-driven-deployment/plan.md
  - specs/004-dapr-event-driven-deployment/research.md
  - specs/004-dapr-event-driven-deployment/data-model.md
  - specs/004-dapr-event-driven-deployment/quickstart.md
  - specs/004-dapr-event-driven-deployment/contracts/events.md
  - AGENTS.md
tests: []
---

## Prompt

"Create an exact step-by-step implementation plan for Phase 5 based on the specification. Include exact code examples and configurations in the plan to guarantee error-free code generation.

### Detailed Concrete Implementation Plan Requirements

1. **Dapr Component Schema Enforcement**:
   - Provide exact YAML manifests for all components in `./dapr/components/`.
   - Ensure `statestore.yaml` follows strict Dapr schema without root `spec.auth` (use `authSecretStore` or metadata instead):
     ```yaml
     apiVersion: dapr.io/v1alpha1
     kind: Component
     metadata:
       name: statestore
       namespace: todo-app
     spec:
       type: state.postgresql
       version: v1
       metadata:
         - name: connectionString
           value: "PLACEHOLDER_NEON_CONNECTION_STRING"
         - name: schema
           value: public
         - name: table
           value: dapr_state
         - name: actorStateStore
           value: "true"
     ```

2. **Helm Chart Deployment Strategy**:
   - Chart location: `./helm/todo-app/`
   - Include templates for deployments: `deployment-backend.yaml`, `deployment-frontend.yaml`, `deployment-audit.yaml`, `deployment-notification.yaml`, `deployment-recurring.yaml`, `deployment-ws-sync.yaml`.
   - Verify label consistency across all deployments:
     - Audit Worker pod label: `app: todo-audit` (or `app: audit-worker`)
     - Backend pod label: `app: todo-backend`
     - Workers must NOT have `dapr.io/app-port` annotation.

3. **Execution Pipeline**:
   - Step 1: Create/verify `./dapr/components/` files.
   - Step 2: Create/verify `./helm/todo-app` chart structure.
   - Step 3: Apply Dapr components (`kubectl apply -f dapr/components/ -n todo-app`).
   - Step 4: Deploy Helm chart (`helm upgrade --install todo-app ./helm/todo-app -n todo-app -f ./helm/todo-app/values-dev.yaml`).
   - Step 5: Rollout restart and verify all pods reach `2/2` status and components are active."

The user requested an implementation plan for Phase 5. The task involved:
1. Running setup-plan.ps1 (seeded plan.md, returned feature spec/plan/specs-dir/branch paths)
2. Loading the spec, constitution, and prior phase plan for conventions
3. Grounding every design decision in the actual repo (backend main.py/auth.py/models.py/database.py, helm templates, values, docs, 006 reference manifests, recurrence values Daily/Weekly/Monthly, frontend structure)
4. Resolving the critical constraint (workers MUST NOT have dapr.io/app-port) via the Dapr gRPC pub/sub subscription model (app-initiated stream, no app channel)
5. Writing plan.md with exact YAML for 4 Dapr components, 6 deployment templates, annotation table, Redis broker, backend events.py, ws-sync main.py, worker code, migration SQL, and values shapes, plus the 5-step execution pipeline
6. Writing research.md (12 decisions), data-model.md, contracts/events.md, quickstart.md
7. Re-checking all 6 constitution gates (all pass) and updating AGENTS.md via update-agent-context.ps1

## Response snapshot

Created branch `004-dapr-event-driven-deployment` plan and design artifacts with:
- **plan.md**: Summary; technical context (Python 3.11, Dapr v1.15, Redis 7, Neon PG); constitution check (all 6 gates PASS, no violations); full source tree; exact reference implementations (4 v1alpha1 components with no spec.auth, 6 deployment templates with the exact annotation table, Redis infra, backend events.py + main.py publish points, ws-sync main.py, shared workers image with per-worker commands, migration SQL, values.yaml/values-dev.yaml shapes); 5-step execution pipeline
- **research.md**: 12 decisions with Decision/Rationale/Alternatives — Dapr runtime, Redis pubsub (configurable), schema-safe statestore via secretKeyRef, kubernetes secretstore, jobs.kubernetes, gRPC worker delivery without app-port (+ documented fallback), statestore-backed recurrence + Jobs API, per-replica ws-sync registry limitation, migration approach, frontend NEXT_PUBLIC_WS_URL, label vs app-id split, dual component locations with idempotent apply
- **data-model.md**: TaskEvent + AuditEvent + Notification + recurrence statestore keys, transitions, isolation rules
- **contracts/events.md**: pub/sub contract (topic tasks, 4 event types, CloudEvent envelope), ws-sync HTTP/WS contract, Jobs API contract, AC-001..003
- **quickstart.md**: dapr init -k, image builds, apply components, helm lint/template, install, rollout, 2/2 + 4 Active verification, event-flow smoke test, troubleshooting
- **AGENTS.md**: updated via update-agent-context.ps1 (opencode), manual markers preserved

## Outcome

- ✅ Impact: Produced a complete, decision-backed implementation plan that resolves the user's hardest constraint (workers without dapr.io/app-port still receive pub/sub events via Dapr gRPC subscriptions) and provides exact manifests/code so the tasks phase can generate error-free implementations.
- 🧪 Tests: No tests written at this stage; validation gates enumerated (helm lint/template, kubectl status, component Active check, smoke test). Unit-test strategy for workers (mock event iterator) documented for the tasks phase.
- 📁 Files: specs/004-dapr-event-driven-deployment/{plan.md, research.md, data-model.md, quickstart.md, contracts/events.md}; AGENTS.md updated
- 🔁 Next prompts: /sp.tasks to break the plan into testable tasks by user story priority
- 🧠 Reflection: The strict no-app-port rule made HTTP pub/sub delivery impossible for workers; the gRPC subscription model (app initiates the stream to the sidecar) is the Dapr-native way to satisfy both event delivery and the annotation rule. The dapr Python SDK subscription API was pinned (dapr==1.15.0) with a documented adaptation fallback to keep code-generation risk low. Per-replica ws-sync broadcast limitation is a known, documented trade-off.

## Evaluation notes (flywheel)

- Failure modes observed: None blocking. Residual risk: exact dapr SDK async subscription method surface may differ across versions — mitigated by pinning the version and documenting the fallback in research.md §6.
- Graders run and results (PASS/FAIL): PASS - all 6 constitution gates; no unresolved NEEDS CLARIFICATION markers
- Prompt variant (if applicable): N/A
- Next experiment (smallest change to try): Verify the dapr Python SDK 1.15.0 `subscribe_topic_events` API signature during the tasks/red phase
