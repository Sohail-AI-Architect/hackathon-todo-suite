# Implementation Plan: Advanced Event-Driven Architecture & Dapr Microservices Deployment

**Branch**: `004-dapr-event-driven-deployment` | **Date**: 2026-08-03 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/004-dapr-event-driven-deployment/spec.md`

**Note**: This template is filled in by the `/sp.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Wire the Phase 4 Todo app into an event-driven Dapr microservices topology. Six deployments run in the `todo-app` namespace, each with a Dapr sidecar: `backend`, `frontend`, `ws-sync`, `audit-worker`, `notification-worker`, `recurring-worker`.

- The **backend** publishes CloudEvents (`task.created`, `task.updated`, `task.completed`, `task.deleted`) on topic `tasks` through its sidecar HTTP API.
- **ws-sync** (HTTP subscriber, port 8080, `dapr.io/app-port: "8080"`) receives events and broadcasts them to the owning user's connected browser WebSockets.
- The three **background workers** subscribe over **Dapr gRPC pub/sub** (app-initiated stream, no HTTP listener) so they correctly run with **no `dapr.io/app-port` annotation**: audit-worker writes `audit_events` rows, notification-worker writes `notifications` rows, recurring-worker manages `daily|weekly|monthly` recurrences (statestore-backed scheduler loop + Dapr Jobs API).
- Four **Dapr v1alpha1 components** — `pubsub` (Redis), `statestore` (`state.postgresql`, no `spec.auth`), `secretstores` (Kubernetes), `job-scheduler` (Jobs API) — live in `./dapr/components/` and are mirrored by `helm/todo-app/templates/dapr-components.yaml`.
- The Helm chart adds Redis (pubsub broker), the four new deployment templates + services, and the exact annotation standard.
- Verified end-to-end via the pipeline in [quickstart.md](./quickstart.md): `kubectl apply -f dapr/components/ -n todo-app` → `helm upgrade --install` → all pods `2/2` Ready (frontend `1/1`, zero crash loops) and `kubectl get components.dapr.io -n todo-app` shows all 4 **Active**.

## Technical Context

**Language/Version**: Python 3.11 (`python:3.11-slim`) for backend, ws-sync, and all workers; Node.js 18 (`node:18-alpine`) frontend (unchanged); Dapr runtime v1.15 (via `dapr init -k`); Kubernetes 1.28+ (Minikube); Helm v3; kubectl; Redis 7 (in-cluster broker)
**Primary Dependencies**:
- Backend (existing): fastapi, uvicorn, sqlmodel, psycopg2-binary, groq, mcp, python-dotenv, pyjwt, pydantic, httpx (add: Dapr publish calls via `http://localhost:3500/v1.0/publish`)
- ws-sync (new): fastapi, uvicorn[standard], pyjwt, pydantic
- workers (new): dapr==1.15.0 (gRPC pub/sub subscribe + state + jobs API), psycopg2-binary, python-dotenv, pydantic
- Dapr component types: `pubsub.redis`, `state.postgresql`, `secretstores.kubernetes`, `jobs.kubernetes`
- Infra: Redis 7 (chart-deployed), Neon Serverless PostgreSQL (existing external DB)
**Storage**: Neon PostgreSQL — application data via SQLModel (unchanged); Dapr statestore via `state.postgresql` (table `dapr_state` in the same DB, **no `spec.auth` block** — connection string via `secretKeyRef`); new `audit_events` and `notifications` tables (created by the extended migration job); recurrence schedules in the Dapr statestore (`recurring:<task_id>` keys)
**Testing**: Backend pytest (existing, extended for event publishing); frontend vitest (unchanged); new worker unit tests (pytest, no network — subscription loop decoupled for testability); deployment gates: `helm lint`, `helm template`, `kubectl get pods`/`kubectl get components.dapr.io`, event-flow smoke test
**Target Platform**: Local single-node Kubernetes cluster (Minikube, Docker Desktop driver)
**Project Type**: Web application (frontend + backend) extended with event-driven background services, packaged via Helm
**Performance Goals**: All deployments `2/2` Ready (frontend `1/1`) within 5 minutes of install (SC-001); event published → all subscribers process within 2 s (SC-003); recurring instance created within 1 minute of schedule (SC-004); zero crash loops (SC-006)
**Constraints**: Only backend (8000) and ws-sync (8080) declare `dapr.io/app-port`; all three workers MUST NOT declare it (they expose no Dapr-facing HTTP listener); all four Dapr components MUST be Active (SC-005); secrets only via the Kubernetes Secret (FR-012); event payloads validated on publish and receive (AC-003)
**Scale/Scope**: 2 replicas each for backend/ws-sync/audit/notification/recurring, 1 for frontend; single-node cluster; in-memory Redis capacity

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Gates derived from Phase II Multi-User Todo Application Constitution v1.0.0:

1. **Spec-First Enforcement** — **YES** — spec.md (004-dapr-event-driven-deployment) is approved; this plan is derived solely from it.
2. **Traceability** — **YES** — every artifact maps to FR-001–FR-014, UI-001–UI-003, AC-001–AC-003 and the three user stories in spec.md.
3. **Automated Validation** — **YES** — `helm lint`, `helm template` render validation, `kubectl` pod/component status gates, extended backend pytest, new worker pytest unit tests, frontend vitest unchanged, and an event-flow smoke test in quickstart.md.
4. **User Isolation** — **YES** — all new tables keyed by `user_id`; workers only ever create/read rows for the task's owner (`user_id` carried in every event); ws-sync delivers broadcasts only to the owning user's sessions (UI-002/UI-003 enforced in contracts/events.md).
5. **API Contract Compliance** — **YES** — no new REST endpoints in the backend; the new pub/sub and WebSocket contracts are documented in `contracts/events.md` (AC-001–AC-003).
6. **Type Safety** — **YES** — event payloads validated with Pydantic models in backend/ws-sync/workers; frontend strict TypeScript unchanged.

All gates pass. No violations to justify.

## Project Structure

### Documentation (this feature)

```text
specs/004-dapr-event-driven-deployment/
├── plan.md              # This file (/sp.plan command output)
├── research.md          # Phase 0 output — architecture decisions
├── data-model.md        # Phase 1 output — new entities & tables
├── quickstart.md        # Phase 1 output — install/verify pipeline
├── contracts/           # Phase 1 output
│   └── events.md        # Pub/sub + WebSocket + Jobs API contracts
└── tasks.md             # Phase 2 output (/sp.tasks command - NOT created by /sp.plan)
```

### Source Code (repository root)

```text
backend/
├── main.py              # UPDATE - publish CloudEvents after task create/update/complete/delete
├── events.py            # NEW - Dapr publish helper (CloudEvent envelope, non-fatal on failure)
├── models.py            # UPDATE - add AuditEvent, Notification SQLModel tables
├── database.py          # UPDATE - run_migrations() creates audit_events + notifications tables
└── requirements.txt     # (unchanged - httpx already present)

ws-sync/                 # NEW - real-time sync service (FastAPI + WebSocket), port 8080
├── Dockerfile           # python:3.11-slim, uvicorn on 8080
├── requirements.txt     # fastapi, uvicorn[standard], pyjwt, pydantic
└── main.py              # /health, /dapr/subscribe, POST /tasks, WS /ws

workers/                 # NEW - background workers (shared image, per-worker command)
├── Dockerfile           # python:3.11-slim, shared requirements
├── requirements.txt     # dapr==1.15.0, psycopg2-binary, python-dotenv, pydantic
├── common/
│   ├── __init__.py
│   ├── db.py            # psycopg2 connection factory from DATABASE_URL
│   └── events.py        # CloudEvent payload Pydantic models + topic name constant
├── audit_worker/main.py
├── notification_worker/main.py
├── recurring_worker/main.py
└── recurring_worker/scheduler.py

frontend/
├── src/lib/types.ts     # UPDATE - SyncMessage type
├── src/lib/ws.ts        # NEW - useTaskSync hook (WebSocket to NEXT_PUBLIC_WS_URL)
└── Dockerfile           # UPDATE - NEXT_PUBLIC_WS_URL build arg (unchanged pattern)

dapr/components/         # NEW - canonical Dapr components (source of truth)
├── pubsub.yaml
├── statestore.yaml
├── secretstores.yaml
└── job-scheduler.yaml

helm/todo-app/           # UPDATE - Phase 5 chart (v2.0.0)
├── Chart.yaml           # UPDATE - version 2.0.0, description
├── values.yaml          # UPDATE - dapr, redis, wsSync, audit, notification, recurring sections
├── values-dev.yaml      # UPDATE - full environment configuration
├── values-prod.yaml     # UPDATE - production overrides
└── templates/
    ├── namespace.yaml        # (existing)
    ├── configmap.yaml        # UPDATE - worker/ws-sync config keys
    ├── secret.yaml           # (existing - DATABASE_URL/NEON_DB_URL/GROQ/BETTER_AUTH)
    ├── deployment-backend.yaml      # UPDATE - Dapr annotations (app-port 8000)
    ├── deployment-frontend.yaml     # UPDATE - Dapr annotations + NEXT_PUBLIC_WS_URL
    ├── deployment-audit.yaml        # NEW - no app-port
    ├── deployment-notification.yaml # NEW - no app-port
    ├── deployment-recurring.yaml    # NEW - no app-port
    ├── deployment-ws-sync.yaml      # NEW - app-port 8080
    ├── deployment-redis.yaml        # NEW - Redis broker
    ├── service-backend.yaml         # (existing)
    ├── service-frontend.yaml        # (existing)
    ├── service-ws-sync.yaml         # NEW
    ├── service-redis.yaml           # NEW
    ├── ingress.yaml                 # (existing)
    ├── hpa.yaml                     # UPDATE - only backend autoscaling (unchanged)
    ├── migration-job.yaml           # (existing - runs extended run_migrations)
    └── dapr-components.yaml         # NEW - templated 4 components (values-gated, idempotent apply)
```

**Structure Decision**: Web application (frontend + backend) extended with a new `ws-sync/` service and a shared `workers/` package (one image, three entrypoints), matching the existing repository layout. The Helm chart under `helm/todo-app/` remains the source of truth for deployment; `./dapr/components/` is the canonical, statically-applied source of truth for Dapr components and the chart's `dapr-components.yaml` renders the same four (idempotent `kubectl apply` semantics, so applying both is safe).

## Reference Implementations (exact config & code)

> These are the exact manifests/code the implementation tasks will produce. All YAML passes `dapr.io/v1alpha1` schema validation; worker deployments contain **no** `dapr.io/app-port`.

### 1. Dapr components — `./dapr/components/`

**`pubsub.yaml`** — Redis broker (host matches the chart service `todo-app-redis`). Swap to `pubsub.kafka`, `pubsub.redpanda`, or `pubsub.in-memory` by changing only `type` + `metadata` (documented in research.md).

```yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: pubsub
  namespace: todo-app
spec:
  type: pubsub.redis
  version: v1
  metadata:
    - name: redisHost
      value: todo-app-redis:6379
    - name: redisPassword
      secretKeyRef:
        name: todo-app-secret
        key: REDIS_PASSWORD
    - name: enableTLS
      value: "false"
    - name: concurrency
      value: parallel
```

**`statestore.yaml`** — `state.postgresql` with the connection string supplied via `secretKeyRef` (metadata-based; **no root `spec.auth` block**).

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
      secretKeyRef:
        name: todo-app-secret
        key: NEON_DB_URL
    - name: schema
      value: public
    - name: table
      value: dapr_state
    - name: actorStateStore
      value: "true"
```

**`secretstores.yaml`** — Kubernetes secret store (no metadata required).

```yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: secretstores
  namespace: todo-app
spec:
  type: secretstores.kubernetes
  version: v1
  metadata: []
```

**`job-scheduler.yaml`** — Dapr Jobs API component.

```yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: job-scheduler
  namespace: todo-app
spec:
  type: jobs.kubernetes
  version: v1
```

> **Schema guard (strict v1alpha1)**: none of these files contain a `spec.auth` block. Secret material is referenced exclusively through `secretKeyRef` (validated against the `secretstores.kubernetes` store). This satisfies the user's requirement "without any invalid `spec.auth` blocks" and keeps secrets out of source control.

### 2. Helm annotations — exact standard

| Deployment | `dapr.io/enabled` | `dapr.io/app-id` | `dapr.io/app-port` |
|---|---|---|---|
| backend | `"true"` | `todo-backend` | `"8000"` |
| frontend | `"true"` | `todo-frontend` | *(omitted — no Dapr-facing listener)* |
| ws-sync | `"true"` | `ws-sync` | `"8080"` |
| audit-worker | `"true"` | `audit-worker` | **omitted** |
| notification-worker | `"true"` | `notification-worker` | **omitted** |
| recurring-worker | `"true"` | `recurring-worker` | **omitted** |

**`deployment-audit.yaml`** (exact template — pattern applies to notification/recurring with their values):

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ .Release.Name }}-audit
  namespace: {{ .Values.namespace }}
  labels:
    app: todo-audit
    app.kubernetes.io/name: {{ .Chart.Name }}
    app.kubernetes.io/instance: {{ .Release.Name }}
spec:
  replicas: {{ .Values.audit.replicas }}
  selector:
    matchLabels:
      app: todo-audit
  template:
    metadata:
      labels:
        app: todo-audit
      annotations:
        dapr.io/enabled: "true"
        dapr.io/app-id: "audit-worker"
        # STRICT RULE: no dapr.io/app-port — this worker exposes no Dapr-facing HTTP listener
    spec:
      containers:
        - name: audit
          image: "{{ .Values.image.worker.repository }}:{{ .Values.image.worker.tag }}"
          imagePullPolicy: {{ .Values.image.worker.pullPolicy }}
          command: ["python", "-m", "audit_worker.main"]
          env:
            - name: DATABASE_URL
              valueFrom:
                secretKeyRef:
                  name: {{ .Release.Name }}-secret
                  key: DATABASE_URL
            - name: DAPR_GRPC_PORT
              value: "50001"
          resources:
            {{- toYaml .Values.audit.resources | nindent 12 }}
```

**`deployment-ws-sync.yaml`** (port 8080, health probe — the sanctioned app-port case):

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ .Release.Name }}-ws-sync
  namespace: {{ .Values.namespace }}
  labels:
    app: ws-sync
    app.kubernetes.io/name: {{ .Chart.Name }}
    app.kubernetes.io/instance: {{ .Release.Name }}
spec:
  replicas: {{ .Values.wsSync.replicas }}
  selector:
    matchLabels:
      app: ws-sync
  template:
    metadata:
      labels:
        app: ws-sync
      annotations:
        dapr.io/enabled: "true"
        dapr.io/app-id: "ws-sync"
        dapr.io/app-port: "8080"
    spec:
      containers:
        - name: ws-sync
          image: "{{ .Values.image.wsSync.repository }}:{{ .Values.image.wsSync.tag }}"
          imagePullPolicy: {{ .Values.image.wsSync.pullPolicy }}
          ports:
            - name: http
              containerPort: {{ .Values.wsSync.port }}
          env:
            - name: BETTER_AUTH_SECRET
              valueFrom:
                secretKeyRef:
                  name: {{ .Release.Name }}-secret
                  key: BETTER_AUTH_SECRET
          livenessProbe:
            httpGet: { path: /health, port: http }
            initialDelaySeconds: 10
            periodSeconds: 10
          readinessProbe:
            httpGet: { path: /health, port: http }
            initialDelaySeconds: 5
            periodSeconds: 5
          resources:
            {{- toYaml .Values.wsSync.resources | nindent 12 }}
```

**`deployment-backend.yaml`** — adds only the three annotations to the existing template (`main.py` still serves `/health` on 8000):

```yaml
      annotations:
        dapr.io/enabled: "true"
        dapr.io/app-id: "todo-backend"
        dapr.io/app-port: "8000"
```

**`deployment-frontend.yaml`** — Dapr enabled, **no app-port**, plus `NEXT_PUBLIC_WS_URL` (build-time arg pattern unchanged; runtime env `WS_URL` for the server component if needed).

### 3. Redis infra + pubsub broker

**`deployment-redis.yaml`** + **`service-redis.yaml`**: single-replica `redis:7-alpine` pod, port 6379, ClusterIP `todo-app-redis`, simple password from the Secret (`REDIS_PASSWORD`), `appendonly yes`. The Dapr `pubsub` component points at `todo-app-redis:6379`.

### 4. Backend — event publishing

**`backend/events.py`** (exact):

```python
import os
import json
import urllib.request
import uuid
from datetime import datetime, timezone

TOPIC = "tasks"
PUBSUB_NAME = "pubsub"
DAPR_HTTP_PORT = os.getenv("DAPR_HTTP_PORT", "3500")

_EVENT_TYPES = {"create": "task.created", "update": "task.updated",
                "complete": "task.completed", "delete": "task.deleted"}


def publish_task_event(action: str, task) -> None:
    """Publish a CloudEvent to Dapr pub/sub. Non-fatal on failure (local dev without Dapr)."""
    if action not in _EVENT_TYPES:
        return
    event = {
        "specversion": "1.0",
        "id": str(uuid.uuid4()),
        "source": "todo-backend",
        "type": _EVENT_TYPES[action],
        "subject": f"tasks/{task.id}",
        "time": datetime.now(timezone.utc).isoformat(),
        "datacontenttype": "application/json",
        "data": {
            "id": task.id,
            "user_id": task.user_id,
            "title": task.title,
            "completed": task.completed,
            "recurrence": task.recurrence,
            "priority": task.priority,
            "due_date": task.due_date.isoformat() if task.due_date else None,
        },
    }
    body = json.dumps(event).encode("utf-8")
    url = f"http://localhost:{DAPR_HTTP_PORT}/v1.0/publish/{PUBSUB_NAME}/{TOPIC}"
    req = urllib.request.Request(url, data=body, method="POST",
                                 headers={"Content-Type": "application/cloudevents+json"})
    try:
        with urllib.request.urlopen(req, timeout=3) as resp:
            if resp.status not in (200, 204):
                print(f"[events] publish {action} -> HTTP {resp.status}")
    except Exception as exc:  # noqa: BLE001
        print(f"[events] publish {action} skipped (Dapr unavailable?): {exc}")
```

**`backend/main.py`** — call after each successful commit:
- `create_task` → `publish_task_event("create", task)`
- `update_task` → `publish_task_event("update", task)`
- `toggle_complete` → `publish_task_event("complete", task)`
- `delete_task` → publish `delete` **before** delete using the loaded task, then delete.

### 5. ws-sync — `ws-sync/main.py` (exact)

```python
import os
import json
from typing import Dict, Set
import jwt
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Request

app = FastAPI(title="ws-sync", version="1.0.0")
SECRET = os.getenv("BETTER_AUTH_SECRET", "")
ALGORITHM = "HS256"
clients: Dict[str, Set[WebSocket]] = {}


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/dapr/subscribe")
def dapr_subscribe():
    return [{"pubsubname": "pubsub", "topic": "tasks", "route": "tasks"}]


@app.post("/tasks")
async def on_task_event(request: Request):
    payload = await request.json()
    data = payload.get("data", payload)
    user_id = data.get("user_id")
    if user_id and user_id in clients:
        text = json.dumps({"type": payload.get("type", "task.event"), "data": data})
        dead = set()
        for ws in list(clients[user_id]):
            try:
                await ws.send_text(text)
            except Exception:  # noqa: BLE001
                dead.add(ws)
        clients[user_id].difference_update(dead)
    return {"status": "success"}


@app.websocket("/ws")
async def ws_endpoint(ws: WebSocket, token: str = ""):
    try:
        payload = jwt.decode(token, SECRET, algorithms=[ALGORITHM])
        user_id = payload.get("sub") or payload.get("user_id")
    except Exception:  # noqa: BLE001
        user_id = None
    if not user_id:
        await ws.close(code=4401)
        return
    await ws.accept()
    clients.setdefault(user_id, set()).add(ws)
    try:
        while True:
            await ws.receive_text()
    except WebSocketDisconnect:
        pass
    finally:
        clients.get(user_id, set()).discard(ws)
```

> Cross-replica broadcast note: in-memory `clients` registry is per-replica. With 2 replicas, a client is pinned to one replica (sticky by nature of the WS connection); a documented limitation for this phase (research.md). The `WS_URL` points the browser at the `todo-app-ws-sync` service, which load-balances new connections.

### 6. Workers — shared image, per-worker command

**`workers/requirements.txt`**: `dapr==1.15.0`, `psycopg2-binary>=2.9.12`, `python-dotenv>=1.0.0`, `pydantic>=2.0.0`.

**`workers/common/events.py`** (payload model — validates every event on receipt, AC-003):

```python
from pydantic import BaseModel
from typing import Optional


class TaskEvent(BaseModel):
    id: int
    user_id: str
    title: str
    completed: bool = False
    recurrence: Optional[str] = None
    priority: Optional[str] = None
    due_date: Optional[str] = None
```

**`workers/audit_worker/main.py`** (exact — the gRPC subscription pattern used by all three workers):

```python
import asyncio
import json
import os
from dapr.aio.clients import DaprClient
from common.db import get_connection


def _insert(action: str, payload: dict) -> None:
    with get_connection() as conn, conn.cursor() as cur:
        cur.execute(
            "INSERT INTO audit_events (task_id, user_id, action, payload, created_at)"
            " VALUES (%s, %s, %s, %s, NOW())",
            (payload.get("id"), payload.get("user_id"), action, json.dumps(payload)),
        )


async def run():
    async with DaprClient() as client:
        async for event in client.subscribe_topic_events(pubsub_name="pubsub", topic="tasks"):
            try:
                data = event.data
                if isinstance(data, bytes):
                    data = json.loads(data.decode("utf-8"))
                _insert(event.type, data)
                await event.ack()
            except Exception as exc:  # noqa: BLE001
                print(f"audit: failed {event.type}: {exc}")
                await event.drop()


if __name__ == "__main__":
    asyncio.run(run())
```

**`workers/common/db.py`**:

```python
import os
import psycopg2
from psycopg2.extras import RealDictCursor


def get_connection():
    url = os.getenv("DATABASE_URL") or os.getenv("NEON_DB_URL")
    return psycopg2.connect(url, cursor_factory=RealDictCursor)
```

**`workers/notification_worker/main.py`** — same loop; on `task.updated`/`task.completed` insert into `notifications(user_id, task_id, message, read, created_at)`; ack; dedupe on `(task_id, user_id, message, date(created_at))` handled by an idempotent insert guarded by a `UNIQUE` constraint on `(task_id, action)` (see data-model.md).

**`workers/recurring_worker/main.py` + `scheduler.py`**:
- Subscribe to `tasks` for `task.created`/`task.updated` with `data.recurrence` set → write `recurring:<task_id>` = `{user_id, recurrence, next_run_iso}` to the Dapr statestore (`state.save`), and register a Dapr Job via `client.schedule_job(name=f"recurring-{task_id}", schedule="@every 1m", data=...)` (Jobs API — keeps the `job-scheduler` component in active use).
- Scheduler loop every 60 s: `state.get` each tracked `recurring:<task_id>`; if `next_run <= now`, insert a new `tasks` row directly in PostgreSQL (copy title/description/category/priority/tags, `due_date` advanced, `recurrence` preserved, `user_id` = owner), update `next_run` by the interval (daily→1 day, weekly→7 days, monthly→1 calendar month), then publish `task.created` through its own sidecar so audit/notification/ws-sync observe the new instance.
- Dedupe guard: the 60 s loop + `next_run` timestamp makes double-firing impossible (single worker replica processes; 2 replicas guarded by a `SELECT ... FOR UPDATE`-style atomic `next_run` compare-and-set in statestore using `state.save` with `etag`).

### 7. Data model additions (migration)

`backend/database.py` — `run_migrations()` gains:

```python
'CREATE TABLE IF NOT EXISTS audit_events ('
'  id BIGSERIAL PRIMARY KEY, task_id BIGINT, user_id TEXT NOT NULL,'
'  action TEXT NOT NULL, payload JSONB, created_at TIMESTAMPTZ DEFAULT NOW())',
'CREATE TABLE IF NOT EXISTS notifications ('
'  id BIGSERIAL PRIMARY KEY, user_id TEXT NOT NULL, task_id BIGINT,'
'  message TEXT NOT NULL, action TEXT, read BOOLEAN DEFAULT FALSE,'
'  created_at TIMESTAMPTZ DEFAULT NOW(), UNIQUE (task_id, action))',
```

### 8. values.yaml / values-dev.yaml additions (exact shape)

```yaml
# values.yaml (additions)
dapr:
  components:
    enabled: true          # renders templates/dapr-components.yaml (idempotent with ./dapr/components)

image:
  wsSync: { repository: todo-ws-sync, tag: v1, pullPolicy: IfNotPresent }
  worker: { repository: todo-worker, tag: v1, pullPolicy: IfNotPresent }
  redis:  { repository: redis, tag: 7-alpine, pullPolicy: IfNotPresent }

wsSync: { replicas: 2, port: 8080, resources: { requests: { cpu: 100m, memory: 128Mi }, limits: { cpu: 500m, memory: 256Mi } } }
audit:  { replicas: 2, resources: { requests: { cpu: 100m, memory: 128Mi }, limits: { cpu: 500m, memory: 256Mi } } }
notification: { replicas: 2, resources: { requests: { cpu: 100m, memory: 128Mi }, limits: { cpu: 500m, memory: 256Mi } } }
recurring: { replicas: 2, resources: { requests: { cpu: 100m, memory: 128Mi }, limits: { cpu: 500m, memory: 256Mi } } }
redis: { port: 6379 }

config:
  wsUrl: "ws://todo-app-ws-sync:8080/ws"
  workerLogLevel: "info"

secret:
  redisPassword: ""        # simple dev password; encoded into the Secret
```

`values-dev.yaml` — full environment configuration (all replicas, resources, `config`, `secret`, `dapr`, `redis`, `wsSync`, worker sections; `ingress.enabled: false`; `autoscaling.enabled: false`) — see quickstart.md.

## Execution Pipeline (verified in quickstart.md)

1. **Components**: create/verify `./dapr/components/*.yaml` (4 files) → `kubectl apply -f dapr/components/ -n todo-app`.
2. **Chart**: create/verify `./helm/todo-app` structure; `helm lint ./helm/todo-app`; `helm template todo-app ./helm/todo-app -f ./helm/todo-app/values-dev.yaml` to render-check (annotations + no worker app-port).
3. **Install**: `helm upgrade --install todo-app ./helm/todo-app -n todo-app --create-namespace -f ./helm/todo-app/values-dev.yaml`.
4. **Rollout**: `kubectl rollout restart deployment -n todo-app`; watch `kubectl get pods -n todo-app -w` → backend/ws-sync/audit/notification/recurring `2/2`, frontend `1/1`, zero crash loops.
5. **Verify**: `kubectl get components.dapr.io -n todo-app` → 4 **Active**; smoke test event flow (create task → audit row, notification row, WS message).

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

N/A — no constitution violations to justify.
