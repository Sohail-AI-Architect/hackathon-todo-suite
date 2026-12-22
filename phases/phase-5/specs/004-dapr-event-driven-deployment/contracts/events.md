# Phase 5 Contracts — Pub/Sub, WebSocket & Jobs API

**Branch**: `004-dapr-event-driven-deployment` | **Date**: 2026-08-03 | **Spec**: [spec.md](../spec.md) | **Plan**: [plan.md](../plan.md)

This file defines the stable, versioned contracts introduced by this feature (AC-001–AC-003). The backend's existing REST contract (`/api/tasks`, `/api/{user_id}/chat`, etc.) is unchanged.

## 1. Pub/Sub contract (topic `tasks`)

| Item | Value |
|---|---|
| PubSub component | `pubsub` |
| Topic | `tasks` |
| Envelope | CloudEvents `1.0` |
| Publisher | `todo-backend` sidecar (`POST http://localhost:3500/v1.0/publish/pubsub/tasks`) |
| Subscribers | `ws-sync` (HTTP route `tasks`), `audit-worker`, `notification-worker`, `recurring-worker` (gRPC) |
| Delivery | at-least-once; subscribers MUST be idempotent |

### Event types

| `type` | Trigger | Audit | Notification | ws-sync |
|---|---|---|---|---|
| `task.created` | POST `/api/tasks` | yes | no | broadcast |
| `task.updated` | PUT `/api/tasks/{id}` | yes | yes | broadcast |
| `task.completed` | PATCH `/api/tasks/{id}/complete` | yes | yes | broadcast |
| `task.deleted` | DELETE `/api/tasks/{id}` | yes | no | broadcast |

### Envelope (publisher → subscribers)

```json
{
  "specversion": "1.0",
  "id": "uuid",
  "source": "todo-backend",
  "type": "task.created",
  "subject": "tasks/42",
  "time": "2026-08-03T12:00:00Z",
  "datacontenttype": "application/json",
  "data": {
    "id": 42,
    "user_id": "usr_abc",
    "title": "Buy groceries",
    "completed": false,
    "recurrence": "weekly",
    "priority": "high",
    "due_date": "2026-08-10T00:00:00Z"
  }
}
```

`data` validates against the Pydantic `TaskEvent` model (AC-003). Invalid payloads are rejected on publish and dropped-with-log on receipt.

## 2. ws-sync HTTP/WS contract (app-port 8080)

### Health

`GET /health` → `200 {"status":"ok"}` (used by Dapr readiness/liveness probes).

### Subscription registration (programmatic)

`GET /dapr/subscribe` →

```json
[{"pubsubname": "pubsub", "topic": "tasks", "route": "tasks"}]
```

### Event delivery (Dapr → ws-sync)

`POST /tasks` — Dapr sends the CloudEvent from §1; ws-sync broadcasts `{"type": "<type>", "data": {...}}` to every socket of `data.user_id`.

### Browser WebSocket

`WS /ws?token=<jwt>` — handshake validates the JWT (HS256, `BETTER_AUTH_SECRET`), user id = `sub` or `user_id` claim (same logic as backend `auth.py`).

- `401` close code `4401` on invalid/missing token.
- On the wire, one JSON message per broadcast (schema above).
- Broadcasts are delivered **only** to sockets whose user id equals `data.user_id` (UI-002/UI-003).

## 3. Dapr Jobs API contract (component `job-scheduler`)

Used by `recurring-worker` via its sidecar (alpha path `v1.0-alpha1/jobs`):

| Operation | Endpoint (sidecar) | Purpose |
|---|---|---|
| Schedule | `POST /v1.0-alpha1/jobs/recurring-<task_id>` | register a recurring job (body: `schedule: "@every 1m"`, `data` = task context) |
| Inspect | `GET /v1.0-alpha1/jobs/recurring-<task_id>` | observability of the schedule registry |
| Remove | `DELETE /v1.0-alpha1/jobs/recurring-<task_id>` | when recurrence is cleared / task deleted |

Callbacks are NOT delivered to the app channel (the recurring worker exposes no app-port); execution is driven by the statestore scheduler loop (see plan.md §6/7).

## 4. Contract stability (AC-001–AC-003)

- AC-001: the envelope, topic name (`tasks`), event `type` values, and route (`tasks`) are fixed for this phase; any change requires a spec update first.
- AC-002: ws-sync's `/health`, `/dapr/subscribe`, `/tasks`, and `/ws` are documented above and validated in the tasks phase (integration tests).
- AC-003: event payloads are validated with Pydantic (`TaskEvent`) on publish and on receipt; malformed events are rejected/quarantined with a logged error, never silently dropped.
