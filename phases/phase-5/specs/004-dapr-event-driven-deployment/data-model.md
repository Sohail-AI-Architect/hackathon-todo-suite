# Phase 5 Data Model — Advanced Event-Driven Architecture & Dapr Microservices Deployment

**Branch**: `004-dapr-event-driven-deployment` | **Date**: 2026-08-03 | **Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

> Only NEW/changed entities are specified here. Existing entities (`User`, `Task`, `Conversation`, `Message`) are unchanged and referenced as-is.

## Entities

### Task Change Event (published on topic `tasks`)

CloudEvent envelope carried over Dapr pub/sub (contract: [contracts/events.md](./contracts/events.md)).

| Field | Type | Notes |
|---|---|---|
| `specversion` | string | `"1.0"` |
| `id` | string (UUID) | unique per publish |
| `source` | string | `todo-backend` (publisher) |
| `type` | string enum | `task.created` \| `task.updated` \| `task.completed` \| `task.deleted` |
| `subject` | string | `tasks/{id}` |
| `time` | ISO-8601 | UTC publish time |
| `datacontenttype` | string | `application/json` |
| `data` | `TaskEvent` object | see below |

**`data` (TaskEvent)** — Pydantic `TaskEvent` in `workers/common/events.py`:

| Field | Type | Notes |
|---|---|---|
| `id` | int | task id |
| `user_id` | str | **owner — isolation key (UI-001)** |
| `title` | str | |
| `completed` | bool | |
| `recurrence` | str \| null | `daily` \| `weekly` \| `monthly` |
| `priority` | str \| null | `high` \| `medium` \| `low` |
| `due_date` | str \| null | ISO-8601 |

Validation: payloads MUST validate against `TaskEvent` on publish (backend) and on receipt (workers, AC-003). Malformed events are dropped with a logged error, never silently swallowed.

### AuditEvent (new table `audit_events`)

Append-only log written by `audit-worker`.

| Column | Type | Constraints |
|---|---|---|
| `id` | BIGSERIAL | PK |
| `task_id` | BIGINT | nullable (delete events reference removed task) |
| `user_id` | TEXT | NOT NULL, index — isolation key (UI-001) |
| `action` | TEXT | NOT NULL — event `type` |
| `payload` | JSONB | full event `data` |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() |

Created by: `CREATE TABLE IF NOT EXISTS audit_events (...)`. Append-only; duplicates from at-least-once delivery are recorded (acceptable for an audit log).

### Notification (new table `notifications`)

User-facing messages written by `notification-worker`.

| Column | Type | Constraints |
|---|---|---|
| `id` | BIGSERIAL | PK |
| `user_id` | TEXT | NOT NULL, index — isolation key (UI-001) |
| `task_id` | BIGINT | NOT NULL |
| `message` | TEXT | NOT NULL |
| `action` | TEXT | NOT NULL — dedupe key |
| `read` | BOOLEAN | DEFAULT FALSE |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() |

Unique constraint: `UNIQUE (task_id, action)`. This makes duplicate event delivery idempotent (FR-014): a second `task.updated` for the same task can never produce two notification rows.

Created by: `CREATE TABLE IF NOT EXISTS notifications (...)`.

## State (Dapr statestore — PostgreSQL table `dapr_state`)

### Recurrence schedule keys (written by `recurring-worker`)

| Key | Value (JSON) | Notes |
|---|---|---|
| `recurring:<task_id>` | `{ user_id, recurrence, next_run_iso }` | authoritative next-run timestamp; advanced atomically (etag) after each firing |
| `recurring-index` | `[task_id, ...]` | list of tracked recurring tasks for the 60 s scan loop |

## State transitions

### Task lifecycle → events

```
create ──► task.created ──► [audit: insert AuditEvent] [notification: none] [ws-sync: broadcast]
update ──► task.updated ──► [audit: insert AuditEvent] [notification: insert] [ws-sync: broadcast]
complete─► task.completed─► [audit: insert AuditEvent] [notification: insert] [ws-sync: broadcast]
delete ──► task.deleted ──► [audit: insert AuditEvent] [notification: none] [ws-sync: broadcast]
```

### Recurrence flow (recurring-worker)

```
task.created/updated (recurrence set)
   └─► statestore recurring:<task_id> = { next_run = now + interval }  +  Jobs API job registered
   └─► 60 s loop: next_run <= now
          └─► INSERT Task (owner user_id preserved)  +  publish task.created
          └─► next_run += interval (daily=1d, weekly=7d, monthly=1 calendar month)  [etag-guarded]
```

## Relationships

- `AuditEvent.user_id` → `User.id` (owner of the affected task).
- `Notification.user_id` → `User.id`; `Notification.task_id` → `Task.id`.
- `TaskEvent.data.user_id` is the isolation key flowing through the entire pipeline (UI-001/UI-002/UI-003).

## Validation rules

- Event payloads: Pydantic `TaskEvent` on publish and receipt (AC-003).
- Recurrence values: only `daily`, `weekly`, `monthly` are processed; anything else is ignored with a logged warning (prevents unbounded schedules).
- Isolation: every worker query/insert is scoped by the event's `user_id`; ws-sync broadcasts only to sockets authenticated as that `user_id` (UI-002).
