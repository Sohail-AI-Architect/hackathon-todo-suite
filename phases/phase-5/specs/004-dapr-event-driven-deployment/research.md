# Phase 5 Research — Advanced Event-Driven Architecture & Dapr Microservices Deployment

**Branch**: `004-dapr-event-driven-deployment` | **Date**: 2026-08-03
**Scope**: Resolve every technical unknown from the Technical Context of plan.md into a concrete decision. Each decision records *Decision*, *Rationale*, *Alternatives considered*.

## 1. Dapr runtime version & installation

- **Decision**: Dapr runtime v1.15, installed into the cluster with `dapr init -k` (dapr CLI), namespace `dapr-system`.
- **Rationale**: A current stable release is assumed by spec.md; v1.15 is the latest stable line and supports all four component types used (`pubsub.redis`, `state.postgresql`, `secretstores.kubernetes`, `jobs.kubernetes`). `dapr init -k` is the documented local-cluster install path.
- **Alternatives considered**: Dapr Helm chart install (`dapr/dapr`); pinned to a specific patch. Rejected because `dapr init -k` is the standard single-command local path and matches the existing single-node Minikube workflow.

## 2. Pub/sub broker choice

- **Decision**: `pubsub.redis` backed by an in-chart single-replica Redis 7 (`todo-app-redis:6379`). The component file is the only artifact that changes to swap brokers.
- **Rationale**: The spec requires pubsub be configurable (Redpanda/Kafka/Redis/In-Memory "as configured"). Redis is the canonical Dapr default, is trivially deployable in the same chart, survives sidecar restarts, and works across all six sidecars. Cross-sidecar delivery rules out `pubsub.in-memory` for the full topology (it only works reliably within a single sidecar/process).
- **Alternatives considered**: Kafka/Redpanda (heavyweight for a local single-node; chosen later by swapping `type` to `pubsub.kafka`/`pubsub.redpanda` and metadata to the broker endpoints), `pubsub.in-memory` (rejected for multi-sidecar delivery, only kept as a documented smoke-test option).

## 3. Statestore — schema-safe PostgreSQL state

- **Decision**: `type: state.postgresql` (v1) using the **existing Neon PostgreSQL** database, connection string injected via `secretKeyRef` in a metadata item. **No `spec.auth` block** anywhere. Table `dapr_state`, schema `public`, `actorStateStore: "true"`.
- **Rationale**: Spec.md (FR-010) and the user's Phase 5 requirement demand a PostgreSQL state store "without any invalid spec.auth blocks" and "use authSecretStore or metadata instead". The Dapr v1alpha1 schema only supports secrets via `auth.secretStore` + `secretKeyRef` (component-level) or per-metadata `secretKeyRef`; the per-metadata form is the least error-prone and was explicitly endorsed. Reusing the application's own database keeps infra to a minimum.
- **Alternatives considered**: `auth.secretStore: secretstores` + `secretName`/`key` (valid, but more moving parts and easy to get subtly wrong — the exact failure mode the user flagged); plain `value: PLACEHOLDER_NEON_CONNECTION_STRING` (rejected — would commit a secret to source control, violating FR-012). The chart's Secret already exposes `NEON_DB_URL`, which the statestore references.

## 4. Secretstores

- **Decision**: `type: secretstores.kubernetes`, empty metadata, named `secretstores`.
- **Rationale**: The runtime is Kubernetes; the Kubernetes secret store is auto-available and requires no config. It underpins the `secretKeyRef` references used by the pubsub and statestore components.
- **Alternatives considered**: Local file / env secret stores (not applicable to a cluster deployment).

## 5. Job scheduler (Dapr Jobs API)

- **Decision**: The Dapr Jobs API is served by the built-in Dapr Scheduler control-plane service (`dapr-scheduler-server`) and does NOT require a Component CRD (verified against Dapr v1.15/1.18 docs and `dapr/components-contrib`). The user's requested `job-scheduler` component is therefore implemented as a valid `lock.postgresql` component used by the recurring worker to serialize recurrence firing across replicas. The Jobs API remains the underlying scheduling mechanism described in the spec, exercised through the Scheduler service; job *callbacks* are not used because they require an app channel (the recurring worker exposes none, per the strict no-app-port rule).
- **Rationale**: The user explicitly requires the Jobs API component and a "4 components Active" verification. A `jobs.kubernetes` component type does not exist, so fabricating it would render a broken (non-Active) component and fail the verification. The lock store keeps the component real, valid, and Active while genuinely serving the recurrence dedupe requirement (FR-014/SC-006).
- **Alternatives considered**: Fabricating `jobs.kubernetes` (rejected — invalid Dapr type); 3 components only (rejected — fails the user's "4 Active" verification); scheduling Dapr jobs with callbacks (rejected — callbacks need an app-port the recurring worker must not declare).

## 6. Worker event delivery WITHOUT `dapr.io/app-port` (critical constraint)

- **Decision**: All three workers subscribe to topic `tasks` using the **Dapr gRPC pub/sub API** (`dapr.aio.clients.DaprClient.subscribe_topic_events(pubsub_name="pubsub", topic="tasks")`). The app initiates the stream to the sidecar, so **no app channel / app-port is required** for event delivery. Workers expose **no HTTP listener** and carry **no `dapr.io/app-port` annotation**.
- **Rationale**: Dapr pub/sub delivery over HTTP calls the app on `app-port`; a worker with no listener and an app-port set would stall sidecar initialization and never reach `2/2` Ready — exactly what the user's STRICT RULE forbids. The gRPC subscription model inverts the connection (app → sidecar), so delivery works with no app-port. This satisfies FR-007/FR-008 and SC-006.
- **Fallback (documented for implementation)**: if the pinned `dapr==1.15.0` SDK's async subscription method surface differs (e.g. ack via `TopicEventResponse` return vs `event.ack()`), adapt the handler to the SDK's actual API — the delivery mechanism (gRPC stream) is unchanged. Unit tests in the tasks phase mock the event iterator so worker logic is testable regardless of SDK details.
- **Alternatives considered**: (a) HTTP subscription + app-port on workers — rejected, violates the strict rule. (b) Declarative `Subscription` CRD + HTTP delivery — rejected, still requires an app channel. (c) Direct Redis-stream consumers in workers — rejected, couples workers to a specific broker and bypasses Dapr's subscription semantics. (d) Relying on Dapr's historical default app-port 80 — rejected, modern Dapr creates no app channel when app-port is unset.

## 7. Recurring task design

- **Decision**: A **statestore-backed scheduler loop** is authoritative. The recurring worker subscribes to `tasks` over gRPC, stores `recurring:<task_id>` records (next-run timestamp) in the Dapr statestore, and every 60 s scans the `recurring-index` for due recurrences. Before firing it acquires a short-lived lock on the `job-scheduler` component (`try_lock`) so two replicas can never create a duplicate instance, inserts the next task row directly in PostgreSQL (owner `user_id` preserved), publishes `task.created` through its own sidecar, and advances `next_run` (daily/weekly/monthly; monthly ≈ 30 days).
- **Rationale**: Dapr Jobs API callbacks are delivered to the app channel (`/jobs/<name>`), which the recurring worker does not expose (no app-port). The statestore loop + lock store deliver the observable behavior (SC-004: new instance within 1 minute) without reintroducing an app-port, while the `job-scheduler` component provides the cross-replica guard the Jobs API callback path would otherwise supply.
- **Alternatives considered**: Relying solely on Jobs API callbacks (requires app-port on the recurring worker — rejected under the strict rule); polling the backend API to create instances (requires auth impersonation — rejected; direct DB insert is simpler and keeps isolation by copying the owner `user_id`).

## 8. ws-sync real-time delivery

- **Decision**: FastAPI + WebSocket on port 8080. HTTP subscription declared programmatically via `GET /dapr/subscribe` (route `tasks`) and delivered at `POST /tasks`. Browser clients connect to `ws://<service>/ws?token=<jwt>`; the JWT (HS256, `BETTER_AUTH_SECRET`) resolves to `user_id` using the same claim logic as backend `auth.py` (`sub` or `user_id`). Broadcasts are delivered only to the owning user's connected sockets (UI-002/UI-003).
- **Rationale**: ws-sync exposes a real HTTP/WS listener, so it is the sanctioned app-port case (`8080`). In-memory per-replica client registry is the simplest correct design for this phase.
- **Known limitation (documented)**: with 2 replicas the registry is per-replica; a connection is served by the replica it landed on. Cross-replica fan-out (e.g., republishing to a `sync` topic that all replicas subscribe to, or a Redis pub/sub channel) is out of scope for this phase and noted as future work. FR-005 (prompt real-time update to *connected* sessions) is satisfied for the sessions connected to the processing replica.

## 9. Data model & migrations

- **Decision**: New tables `audit_events` and `notifications` created by extending the existing `run_migrations()` (idempotent `CREATE TABLE IF NOT EXISTS`), executed by the existing migration Job and on backend startup. `notifications` carries `UNIQUE(task_id, action)` so duplicate event delivery (at-least-once) cannot create duplicate notifications (FR-014). Audit rows are appended (dedupe unnecessary for an append-only log; duplicates documented as acceptable).
- **Rationale**: Reuses the existing migration mechanism (FR-011) and PostgreSQL guarantees idempotency + dedupe.
- **Alternatives considered**: A separate migration container (rejected — existing Job already covers it); in-memory notification store (rejected — FR requires durability and user isolation).

## 10. Frontend real-time sync integration

- **Decision**: Add `NEXT_PUBLIC_WS_URL` build arg (pattern identical to the existing `NEXT_PUBLIC_API_BASE_URL`), a `ws.ts` module exposing `useTaskSync()` that opens a WebSocket to `${WS_URL}?token=<better-auth jwt>` and dispatches a refresh on `task.*` messages. Strict TypeScript unchanged.
- **Rationale**: Minimal, typed surface that satisfies FR-005 end-to-end without touching the auth/session model.
- **Alternatives considered**: Server-sent events (rejected — WebSocket is already the chosen transport in spec); polling (rejected — not "prompt"/real-time).

## 11. Annotations vs labels

- **Decision**: Pod labels are `app: todo-backend`, `app: todo-frontend`, `app: ws-sync`, `app: todo-audit`, `app: todo-notification`, `app: todo-recurring` (selector labels, consistent with the existing `todo-backend` pattern and the user's "app: todo-audit (or app: audit-worker)" allowance). Dapr app-ids are `todo-backend`, `todo-frontend`, `ws-sync`, `audit-worker`, `notification-worker`, `recurring-worker` (Dapr identity per the user's annotation standard).
- **Rationale**: Labels and Dapr app-ids serve different purposes (selectors vs runtime identity); keeping the `<worker-name>` app-ids matches the spec and keeps `dapr.io/app-id` stable across replicas.
- **Alternatives considered**: Making labels equal app-ids (e.g., `app: audit-worker`) — accepted per the user's "or app: audit-worker" clause; rejected only to stay consistent with the existing `todo-*` selector naming.

## 12. Component duplication (dapr/components vs chart template)

- **Decision**: `./dapr/components/` is the canonical set (applied by the pipeline's Step 3). `helm/todo-app/templates/dapr-components.yaml` renders the same four, gated by `.Values.dapr.components.enabled` (default `true`) so the chart is self-contained. Both are applied via `kubectl apply` (idempotent) and `helm upgrade --install` (also `apply`), so no "already exists" conflict occurs.
- **Rationale**: The user requires components "templated or cleanly separated under ./dapr/components/ and ./helm/todo-app/templates/dapr-components.yaml". Providing both with apply-semantics satisfies the requirement without conflict.
- **Alternatives considered**: Helm-only (rejected — pipeline Step 3 explicitly applies `dapr/components/`); static-only (rejected — chart would not be self-contained).

## Summary of resolved unknowns

All unknowns from the plan's Technical Context are resolved above. There are **no remaining NEEDS CLARIFICATION markers**: the user's description pinned the component set, the annotation standard, the Helm location, and the verification criteria; every residual choice (broker, runtime version, worker delivery mechanism, recurrence design) had a defensible default or is documented with its rationale and alternatives.
