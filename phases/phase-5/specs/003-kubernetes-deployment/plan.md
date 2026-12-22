# Implementation Plan: Local Kubernetes Deployment of the Todo AI Chatbot

**Branch**: `003-kubernetes-deployment` | **Date**: 2026-08-01 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/003-kubernetes-deployment/spec.md`

**Note**: This template is filled in by the `/sp.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Containerize the existing FastAPI backend (port 8000) and Next.js frontend (port 3000) as optimized Docker images, package the application as a versioned Helm chart (`helm/todo-app`) with environment-specific values, and deploy it to a local Minikube cluster in the `todo-app` namespace. The deployment exposes the app to a browser, persists data via a database connection string supplied through a Secret, auto-recovers failed instances via health probes, scales on load via an HPA, and keeps all AI-assistant capabilities (task creation, English/Urdu responses, voice input) intact. A complete `docs/LOCAL_DEPLOYMENT.md` walkthrough supports one-command local install and verification.

## Technical Context

**Language/Version**: Python 3.11 (backend container, `python:3.11-slim`); Node.js 18 (frontend container, `node:18-alpine`); Kubernetes 1.28+ via Minikube; Helm v3; kubectl; Docker 24+  
**Primary Dependencies**:
- Backend (existing app): fastapi, uvicorn, sqlmodel, psycopg2-binary, groq, mcp, python-dotenv, pyjwt, pydantic
- Frontend (existing app): next@14.2.2, react@18, tailwindcss, better-auth
- Infra/tooling: Docker Desktop, Minikube, kubectl, Helm v3; optional AIOps helpers: `docker ai` (Gordon), `kubectl-ai`, `kagent`
**Storage**: Neon Serverless PostgreSQL (existing, external) via SQLModel — connection string injected through a Kubernetes Secret; SQLite file-based fallback documented for environments without an external database (decision in research.md)  
**Testing**: Backend pytest (existing); frontend vitest (existing); deployment validation via `helm lint`, `helm template` render, `kubectl` status checks, and manual end-to-end verification  
**Target Platform**: Local single-node Kubernetes cluster (Minikube) on Windows with Docker Desktop driver  
**Project Type**: Web application (frontend + backend) packaged and deployed via Helm  
**Performance Goals**: Full install to healthy state within 5 minutes (SC-002); failed instance recovery within 60 seconds (SC-004); AI-assistant response behavior identical to local development  
**Constraints**: Bounded by local machine resources (conservative replicas and resource limits); secrets never in plain text or logs; deployment must succeed without a public registry or TLS  
**Scale/Scope**: Local single-node cluster; 2 backend replicas and 1 frontend replica by default; backend autoscaling bounded (min 1, max 5)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Gates derived from Phase II Multi-User Todo Application Constitution v1.0.0:

1. **Spec-First Enforcement** — Does every code change in this plan originate
   from an approved `/specs/` document? **YES** — spec.md (003-kubernetes-deployment) is approved; this plan is derived solely from it.
2. **Traceability** — Are all changes traceable to a user story, API contract,
   or DB schema? **YES** — every deliverable (Dockerfiles, chart templates, config wiring, documentation) maps to FR-001–FR-016 and the three user stories in spec.md.
3. **Automated Validation** — Does the plan include automated tests, type
   checking, and contract validation in the task breakdown? **YES** — `helm lint`, `helm template` render validation, `kubectl` status verification, existing pytest/vitest gates unchanged, and explicit end-to-end checks.
4. **User Isolation** — Does the data model and every endpoint enforce
   `user_id` scoping? **N/A** — no new data endpoints or data-model changes; the deployment repackages existing, already-isolated endpoints (verified in 002 spec) unchanged.
5. **API Contract Compliance** — Do all proposed endpoints match the
   documented paths/methods/payloads in `/specs/api/`? **N/A** — no new REST endpoints; the existing `/health` endpoint is reused for probes and documented in `contracts/deployment.md`.
6. **Type Safety** — Does the plan account for strict TypeScript and Pydantic
   validations? **YES** — the only application-code changes are minimal env-wiring (frontend `api.ts` env var alias, backend `main.py` CORS origins from env); existing strict TS and Pydantic gates remain unchanged.

All gates pass. No violations to justify.

## Project Structure

### Documentation (this feature)

```text
specs/003-kubernetes-deployment/
├── plan.md              # This file (/sp.plan command output)
├── research.md          # Phase 0 output (/sp.plan command)
├── data-model.md        # Phase 1 output (/sp.plan command)
├── quickstart.md        # Phase 1 output (/sp.plan command)
├── contracts/           # Phase 1 output (/sp.plan command)
│   └── deployment.md
└── tasks.md             # Phase 2 output (/sp.tasks command - NOT created by /sp.plan)
```

### Source Code (repository root)

```text
backend/
├── Dockerfile           # NEW - python:3.11-slim multi-stage, port 8000, uvicorn
├── .dockerignore        # NEW - exclude venv, __pycache__, .env, logs
├── main.py              # UPDATE - read CORS_ORIGINS from env (ConfigMap)
├── database.py          # existing - reads NEON_DB_URL (mapped from Secret key DATABASE_URL)
└── requirements.txt     # existing

frontend/
├── Dockerfile           # NEW - node:18-alpine multi-stage (deps -> build -> serve), port 3000
├── .dockerignore        # NEW - exclude node_modules, .next, build artifacts
├── next.config.mjs      # existing
└── src/lib/api.ts       # UPDATE - honor NEXT_PUBLIC_API_BASE_URL (build arg), fallback to NEXT_PUBLIC_API_URL

006-phase-4-kubernetes/  # Static reference manifests (dev fallback / docs)
├── namespace.yaml       # todo-app namespace
├── configmap.yaml       # DATABASE_PORT, CORS_ORIGINS, LOG_LEVEL
└── secret.yaml          # DATABASE_URL, OPENAI_API_KEY, GROQ_API_KEY (base64)

helm/todo-app/           # NEW - packaged chart (source of truth for deployment)
├── Chart.yaml           # name todo-app, version 1.0.0, appVersion matching image tag
├── values.yaml          # defaults: image repos/tags, replica counts, service types, resources, HPA bounds
├── values-dev.yaml      # dev overrides (lower resources, DEBUG log level)
├── values-prod.yaml     # prod overrides (more replicas, INFO, ingress enabled)
└── templates/
    ├── namespace.yaml        # todo-app namespace (helm-managed)
    ├── configmap.yaml        # non-sensitive config from values
    ├── secret.yaml           # sensitive values from .Values.secret (base64)
    ├── deployment-backend.yaml   # 2 replicas, port 8000, liveness+readiness on /health
    ├── deployment-frontend.yaml  # 1 replica, port 3000, probes
    ├── service-backend.yaml      # ClusterIP :8000
    ├── service-frontend.yaml     # NodePort :3000
    ├── ingress.yaml              # /api -> backend, / -> frontend (values-gated)
    ├── hpa.yaml                  # CPU threshold, min/max from values
    └── migration-job.yaml        # idempotent DB migration Job (run_migrations)

docs/
└── LOCAL_DEPLOYMENT.md   # NEW - step-by-step local deployment guide
```

**Structure Decision**: Web application (frontend + backend) matching the existing repository layout. The Helm chart under `helm/todo-app/` is the source of truth for the deployment; the static `006-phase-4-kubernetes/` manifests are kept as reference/dev fallback artifacts required by the spec. Only two minimal application-code changes are needed for env configurability (CORS origins and the frontend API base URL env alias); everything else is packaging and orchestration.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

N/A — no constitution violations to justify.
