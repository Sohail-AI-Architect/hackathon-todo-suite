---
id: 1
title: create-dapr-event-driven-deployment-spec
stage: spec
date: 2026-08-03T00:00:00+00:00
surface: cli
model: oc/deepseek-v4-flash-free
feature: 004-dapr-event-driven-deployment
branch: 004-dapr-event-driven-deployment
user: dev-sohail
command: /sp.specify "Please specify the complete architectural and functional requirements for Phase 5 (Advanced Event-Driven Architecture & Kubernetes Dapr Microservices Deployment) based on Phase 4 foundation."
labels: [specification, spec, dapr, kubernetes, event-driven, deployment]
links:
  spec: specs/004-dapr-event-driven-deployment/spec.md
  ticket: null
  adr: null
  pr: null
files:
  - specs/004-dapr-event-driven-deployment/spec.md
  - specs/004-dapr-event-driven-deployment/checklists/requirements.md
  - history/prompts/004-dapr-event-driven-deployment/1-create-dapr-event-driven-deployment-spec.spec.prompt.md
tests: []
---

## Prompt

"Please specify the complete architectural and functional requirements for Phase 5 (Advanced Event-Driven Architecture & Kubernetes Dapr Microservices Deployment) based on Phase 4 foundation.

### Core Objectives & Architecture Scope
1. **Dapr Microservices Architecture Integration**:
   - Integrate Dapr sidecars across all microservices: `backend`, `frontend`, `ws-sync`, `audit-worker`, `notification-worker`, and `recurring-worker`.
   - Maintain pub/sub event stream between Backend (publisher) and Workers (subscribers).

2. **Dapr Component Specifications (Strict v1alpha1 Validation)**:
   - `pubsub` (Redpanda / Kafka / Redis / In-Memory as configured for event messaging).
   - `statestore` (PostgreSQL state component using `state.postgresql` without any invalid `spec.auth` blocks).
   - `secretstores` (Kubernetes secret store integration).
   - `job-scheduler` (Dapr Jobs API component for recurring tasks).

3. **Kubernetes Annotations Standard**:
   - **Backend**: `dapr.io/enabled: "true"`, `dapr.io/app-id: "todo-backend"`, `dapr.io/app-port: "8000"`.
   - **WS-Sync**: `dapr.io/enabled: "true"`, `dapr.io/app-id: "ws-sync"`, `dapr.io/app-port: "8080"`.
   - **Background Workers** (`audit-worker`, `notification-worker`, `recurring-worker`):
     * `dapr.io/enabled: "true"`
     * `dapr.io/app-id: "<worker-name>"`
     * **STRICT RULE**: Do NOT add `dapr.io/app-port` annotation to workers unless the worker exposes a health-check/callback HTTP listener. Adding an app-port to non-listening background workers blocks Dapr sidecar initialization and prevents pods from reaching Ready (2/2) state.

4. **Helm Chart & Directory Structure**:
   - Helm directory path must strictly be `./helm/todo-app`.
   - `Chart.yaml` must exist at `./helm/todo-app/Chart.yaml`.
   - `values-dev.yaml` must contain full environment configuration.
   - All Dapr components must be templated or cleanly separated under `./dapr/components/` and `./helm/todo-app/templates/dapr-components.yaml`.

5. **Functional Verification Criteria**:
   - All deployments must scale to 2 replicas (except frontend 1 replica) and reach `2/2` Ready state with zero crash loops.
   - `kubectl get components.dapr.io -n todo-app` must list all 4 components as Active."

The user requested a feature specification for Phase 5: advanced event-driven architecture with Dapr microservices deployment on Kubernetes, based on the Phase 4 foundation. The task involved:
1. Analyzing the repo state (branch 003-kubernetes-deployment, no commits, no remotes; existing specs 001-003; Phase 4 Helm chart at ./helm/todo-app)
2. Generating short name "dapr-event-driven-deployment"; computing next number 004 (highest existing branch/spec number was 003)
3. Creating branch 004-dapr-event-driven-deployment via create-new-feature.ps1 (worked around the known PowerShell 5.1 Join-Path multi-arg limitation by creating the prompts dir manually)
4. Writing a technology-agnostic specification with 3 prioritized user stories, 14 functional requirements, 7 key entities, user isolation + API contract validation sections, 8 edge cases, 7 measurable success criteria, and assumptions
5. Creating and validating the requirements checklist (all items pass, no NEEDS CLARIFICATION markers)
6. Creating a PHR

## Response snapshot

Created branch `004-dapr-event-driven-deployment` and wrote a complete specification with:
- 3 user stories (P1-P3): automatic background processing after task changes (audit, notifications, real-time sync via pub/sub), one-command healthy deployment of all six services with sidecars, and scheduled recurring-task processing
- 14 functional requirements covering decoupled event-driven processing, durable audit records, notifications, real-time sync, recurring tasks, per-service sidecars, the strict no-app-port rule for non-listening workers, idempotent repeatable install, durable state, Active components, secure secrets, broker outage tolerance, and duplicate-safe processing
- 7 key entities (Task Change Event, Event Topic, Audit Record, Notification, Recurring Task Rule, Scheduled Job, Sync Message)
- User Isolation Requirements (UI-001..003) and API Contract Validation (AC-001..003) kept as mandatory sections since events carry user data and sync service exposes an HTTP contract
- 8 edge cases including the strict rule violation (advertised port with no listener), duplicate delivery, subscriber crash, racing replicas on scheduled jobs, and rolling updates
- 7 measurable, technology-agnostic success criteria (5-minute install, 100% event delivery, 2-second real-time sync, 1-minute schedule tolerance, 4 Active components, zero crash loops, automatic recovery)
- Assumptions documenting reasonable defaults (current stable Dapr runtime, configurable event broker, database-backed state store, job scheduler only for the recurring worker, no new end-user features, single-node verification cluster)

## Outcome

- ✅ Impact: Created a comprehensive, technology-agnostic specification for Phase 5 that captures the event-driven architecture, the strict Dapr annotation standard, the 4-component v1alpha1 set, the required Helm structure, and the functional verification criteria as observable, testable behavior.
- 🧪 Tests: No tests written at this stage. Acceptance scenarios defined per user story for future validation.
- 📁 Files: specs/004-dapr-event-driven-deployment/spec.md, specs/004-dapr-event-driven-deployment/checklists/requirements.md
- 🔁 Next prompts: /sp.plan to create the implementation plan
- 🧠 Reflection: The user description was detailed enough that no NEEDS CLARIFICATION markers were required; technical specifics were confined to the Input line and Assumptions so the functional body stays stakeholder-readable. Re-used the known workaround for the create-new-feature.ps1 PowerShell 5.1 Join-Path limitation (manually created the prompts directory).

## Evaluation notes (flywheel)

- Failure modes observed: create-new-feature.ps1 errored on `Join-Path $repoRoot 'history' 'prompts' $branchName` (PS 5.1 positional-parameter binding) after creating the branch and spec; prompts dir created manually. No spec quality failures.
- Graders run and results (PASS/FAIL): PASS - all checklist items satisfied on first iteration
- Prompt variant (if applicable): N/A
- Next experiment (smallest change to try): Fix Join-Path multi-path call in create-new-feature.ps1 for PS 5.1 compatibility
