# Data Model: Local Kubernetes Deployment

**Created**: 2026-08-01 | **Feature**: 003-kubernetes-deployment

## Overview

This feature introduces **no application schema changes**. The application entities below are already defined and persist in the database referenced by the deployment's connection string (a Secret value mapped to the container variable the backend reads). This document restates the persisted application data model and defines the deployment-time configuration model introduced by this phase.

## Application Entities (existing, unchanged)

### User

- `id: str` (PK) — auth user identifier (email-based, from auth provider).
- `email: str` (unique, required), `name: str` (required), `password_hash: str?`.
- Relationships: owns many `Task` and `Conversation`.
- Isolation: every data query is scoped by this user's `id` (existing behavior, unchanged).

### Task

- `id: int?` (PK), `user_id: str` (FK → users.id, required) — owner isolation boundary.
- Content: `title` (required), `description?`, `category?`, `priority?`, `due_date?`, `recurrence?`, `tags?`.
- State: `completed: bool` (default false); `created_at`/`updated_at` timestamps.
- Created, updated, completed, deleted only for the authenticated owner.

### Conversation

- `id: int?` (PK), `user_id: str` (FK → users.id, indexed, required) — owner isolation boundary.
- `title?`, `created_at`, `updated_at`.
- Has many `Message` (cascade delete).

### Message

- `id: int?` (PK), `conversation_id: int` (FK → conversations.id, indexed, required).
- `role: str` (`user` | `assistant`), `content: str` (required), `created_at`.

### Persistence Contract (deployment)

- All entities persist in the database reachable via the deployment Secret key `DATABASE_URL`, mapped to the backend's `NEON_DB_URL` env var.
- No PVC/volume is required: the database is external (or a file-based SQLite store for the offline fallback).
- Data must survive pod restarts and redeploys (spec: "previously created tasks and conversations are still present").

## Deployment Configuration Model (this feature)

Defines the data Kubernetes manages for this deployment. All values are rendered by the Helm chart from `values*.yaml`.

### Namespace

- `todo-app`: isolated home for all chart resources. Managed by the chart; referenced by every resource.

### ConfigMap (non-sensitive)

| Key | Source (values) | Consumer |
|-----|-----------------|----------|
| `DATABASE_PORT` | `.Values.config.databasePort` | backend (informational) |
| `CORS_ORIGINS` | `.Values.config.corsOrigins` | backend `main.py` (read at startup) |
| `LOG_LEVEL` | `.Values.config.logLevel` | backend logging |

### Secret (sensitive, base64)

| Key | Source (values) | Consumer |
|-----|-----------------|----------|
| `DATABASE_URL` | `.Values.secret.databaseUrl` | backend `NEON_DB_URL` |
| `GROQ_API_KEY` | `.Values.secret.groqApiKey` | backend `chat_agent.py` |
| `OPENAI_API_KEY` | `.Values.secret.openaiApiKey` | reserved (spec key, unused by app) |
| `BETTER_AUTH_SECRET` | `.Values.secret.betterAuthSecret` | backend `auth.py` |

> Values come from environment variables or a local `values-<env>.yaml`; the chart never embeds real credentials.

### Deployments / Services / Ingress / HPA / Job

- `deployment-backend`: 2 replicas, port 8000, liveness+readiness on `GET /health`.
- `deployment-frontend`: 1 replica, port 3000, probes.
- `service-backend`: ClusterIP :8000 → backend pods.
- `service-frontend`: NodePort :3000 → frontend pods.
- `ingress`: `/api` → backend, `/` → frontend (enabled via `.Values.ingress.enabled`).
- `hpa`: backend CPU target, `minReplicas`/`maxReplicas` from values.
- `migration-job`: runs the backend image executing idempotent `run_migrations()` (all statements are `ADD COLUMN IF NOT EXISTS`).

### State Transitions

- Pod lifecycle: `Pending → Running/Ready` via image pull + readiness probe; `Running → Restarted` on liveness probe failure; `Ready → NotReady` removes the pod from service endpoints.
- HPA: replica count moves between `minReplicas` and `maxReplicas` on sustained CPU above/below the target.
- Migration Job: runs to `Completed` (idempotent, safe to re-run).

## Validation Rules

- Secret keys are base64-encoded by the template at render time (`b64enc`).
- No secret value appears in ConfigMap, logs, or plain-text files in the repository.
- Environment overrides (`values-dev.yaml`, `values-prod.yaml`) override only their own scope; values must not leak across environments.
