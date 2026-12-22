# Event-Driven Architecture Guide (Phase 5)

**Branch**: `004-dapr-event-driven-deployment` | **Date**: 2026-08-03

This document describes the Phase 5 event-driven topology: six services, each with a Dapr sidecar, communicating over pub/sub.

## Topology

| Deployment | Dapr `app-id` | `dapr.io/app-port` | Role |
|---|---|---|---|
| backend | `todo-backend` | `8000` | Publishes task lifecycle events |
| frontend | `todo-frontend` | *(none)* | UI; receives real-time updates over WebSocket |
| ws-sync | `ws-sync` | `8080` | HTTP pub/sub subscriber + WebSocket broadcaster |
| audit-worker | `audit-worker` | *(none)* | gRPC subscriber → `audit_events` rows |
| notification-worker | `notification-worker` | *(none)* | gRPC subscriber → `notifications` rows |
| recurring-worker | `recurring-worker` | *(none)* | gRPC subscriber + recurrence scheduler |

> **Strict rule**: background workers declare no `dapr.io/app-port` because they expose no Dapr-facing HTTP listener. Only backend (8000) and ws-sync (8080) declare it. Workers receive pub/sub events over the Dapr **gRPC streaming subscription** (app-initiated), which needs no app channel.

## Dapr components (4)

Applied from `./dapr/components/` (pipeline Step 3); mirrored by `helm/todo-app/templates/dapr-components.yaml`.

| Component | Type | Purpose |
|---|---|---|
| `pubsub` | `pubsub.redis` | Task event messaging (`todo-app-redis:6379`) |
| `statestore` | `state.postgresql` | Dapr state (`dapr_state` table, Neon DB, no `spec.auth`) |
| `secretstores` | `secretstores.kubernetes` | Secret resolution for components |
| `job-scheduler` | `lock.postgresql` | Cross-replica lock guarding recurrence firing |

> The Dapr **Jobs API** is a core building block served by the Dapr Scheduler service (`dapr-scheduler-server`) and needs no Component CRD; the `job-scheduler` component is a PostgreSQL lock store that prevents two recurring-worker replicas from creating duplicate task instances.

## Event flow

```
User action → backend → POST /v1.0/publish/pubsub/tasks  (CloudEvent)
              │
              ├──► ws-sync (HTTP /dapr/subscribe + /tasks) → broadcast to owner's WebSockets
              ├──► audit-worker (gRPC stream) → INSERT audit_events
              ├──► notification-worker (gRPC stream) → INSERT notifications (ON CONFLICT dedupe)
              └──► recurring-worker (gRPC stream) → statestore recurrence schedule
                       └──► 60 s loop + job-scheduler lock → INSERT next task instance + publish task.created
```

Event types: `task.created`, `task.updated`, `task.completed`, `task.deleted`. Contract: `specs/004-dapr-event-driven-deployment/contracts/events.md`.

## Recurring tasks

- Values: `daily`, `weekly`, `monthly` (monthly ≈ 30 days).
- The recurring-worker keeps `recurring:<task_id>` records in the Dapr statestore with the next run time; a 60 s loop fires due recurrences under the `job-scheduler` lock (owner-scoped, preserving `user_id`).

## Verification

```bash
kubectl get components.dapr.io -n todo-app      # 4 components
kubectl get pods -n todo-app -w                  # all 2/2 (frontend 1/1), zero crash loops
```

See `specs/004-dapr-event-driven-deployment/quickstart.md` for the full pipeline.
