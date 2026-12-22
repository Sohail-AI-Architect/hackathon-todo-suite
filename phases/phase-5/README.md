# Phase 5 — Event-Driven Microservices with Dapr

Evolves the Kubernetes deployment into an event-driven system. Task changes
become CloudEvents published through Dapr pub/sub, and background services
react to them: live WebSocket updates, audit logging, notifications and
recurring tasks.

## Architecture

```mermaid
flowchart LR
    UI["Next.js frontend"] -->|REST + JWT| API["backend (FastAPI)<br/>todo-backend"]
    API -->|"POST /v1.0/publish/pubsub/tasks"| PUB[("pubsub (Redis)")]
    PUB --> WS["ws-sync :8080"]
    PUB --> AUD["audit-worker"]
    PUB --> NOTIF["notification-worker"]
    PUB --> REC["recurring-worker"]
    WS -->|WebSocket| UI
    AUD --> DB[("Neon PostgreSQL")]
    NOTIF --> DB
    REC --> DB
    REC -->|task.created| PUB
    API --> DB
```

Six deployments, each with a Dapr sidecar:

| Service | Role |
| --- | --- |
| `backend` | Publishes `task.created`, `task.updated`, `task.completed`, `task.deleted` events |
| `frontend` | UI; receives real-time updates over WebSocket |
| `ws-sync` | HTTP pub/sub subscriber that broadcasts events to the owning user's WebSockets |
| `audit-worker` | Persists task events to `audit_events` |
| `notification-worker` | Creates deduplicated rows in `notifications` |
| `recurring-worker` | Schedules and fires recurring tasks (`daily`, `weekly`, `monthly`) under a distributed lock |

## Dapr components

- `pubsub` — `pubsub.redis`
- `statestore` — `state.postgresql`
- `secretstores` — `secretstores.kubernetes`
- `job-scheduler` — `lock.postgresql` (prevents duplicate recurring task firing)

Component manifests live in [`dapr/components/`](dapr/components/) and are
mirrored in the Helm chart.

## Quick start

```bash
# Build the additional images
cd phases/phase-5
docker build -t todo-ws-sync:v1 -f ws-sync/Dockerfile ws-sync/
docker build -t todo-worker:v1 -f workers/Dockerfile workers/

# Deploy using the Helm chart plus an untracked values-local.yaml
# (see docs/LOCAL_DEPLOYMENT.md and docs/EVENT_DRIVEN.md for the full pipeline)
helm upgrade --install todo-app ./helm/todo-app -n todo-app --create-namespace \
  -f helm/todo-app/values-local.yaml
```

## Tests and checks

```bash
# Frontend
cd phases/phase-5/frontend
npm run typecheck && npm run lint && npm test && npm run build

# Backend (auth + event publishing; test_mcp_tools.py needs a disposable DB)
cd phases/phase-5/backend
python -m pytest tests/test_auth.py tests/test_events.py -q

# Workers (PYTHONPATH must point at the workers directory)
cd phases/phase-5/workers
PYTHONPATH=. python -m pytest tests -q     # Windows PowerShell: $env:PYTHONPATH="."; python -m pytest tests -q

# WebSocket sync service
cd phases/phase-5/ws-sync
python -m pytest tests -q
```

This phase adds frontend WebSocket sync (`NEXT_PUBLIC_WS_URL`, default
`ws://localhost:8080/ws`) on top of the Phase 4 environment variables.

## Docs and specs

- Event-driven guide: [`docs/EVENT_DRIVEN.md`](docs/EVENT_DRIVEN.md)
- Local deployment guide: [`docs/LOCAL_DEPLOYMENT.md`](docs/LOCAL_DEPLOYMENT.md)
- Dapr spec: [`specs/004-dapr-event-driven-deployment/`](specs/004-dapr-event-driven-deployment/)
- Event contract: [`specs/004-dapr-event-driven-deployment/contracts/events.md`](specs/004-dapr-event-driven-deployment/contracts/events.md)
- Previous step: [`../phase-4/`](../phase-4/)
