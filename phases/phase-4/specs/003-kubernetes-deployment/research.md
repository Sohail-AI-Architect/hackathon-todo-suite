# Research & Decisions: Local Kubernetes Deployment

**Created**: 2026-08-01 | **Feature**: 003-kubernetes-deployment

## Decisions

### 1. Container Image Strategy for Minikube

**Decision**: Build images locally with the standard `docker build` command (tags `todo-backend:v1`, `todo-frontend:v1`), then load them into the Minikube node with `minikube image load todo-backend:v1 todo-frontend:v1`. Deployments use `imagePullPolicy: IfNotPresent`.

**Rationale**: Requires no container registry, keeps the build step separate and reproducible on any host, and matches the explicit requirement in the feature brief. `IfNotPresent` prevents the node from attempting a network pull for a locally loaded image.

**Alternatives considered**:
- `eval $(minikube docker-env)` + build directly against the Minikube daemon: couples the build to a running Minikube and is host-specific; harder to reproduce in CI.
- Pushing to a local registry (e.g., `registry:2` on Minikube): adds an extra moving part and pull-secret management with no benefit at this scale.

### 2. Backend Environment Variable Mapping (Secret `DATABASE_URL`)

**Decision**: The `secret.yaml` template defines the key `DATABASE_URL` (base64) exactly as the spec requires. The `deployment-backend.yaml` env entry maps it to the variable the application actually reads at runtime: `NEON_DB_URL` sourced from the Secret key `DATABASE_URL`. `GROQ_API_KEY` and `BETTER_AUTH_SECRET` are also supplied from the Secret.

**Rationale**: The spec mandates a Secret key named `DATABASE_URL`, while the existing `backend/database.py` reads `NEON_DB_URL`. Mapping Secret key → container env var satisfies both without touching `database.py`.

**Alternatives considered**:
- Rename the code to read `DATABASE_URL`: unnecessary code churn; the mapping approach preserves both the spec key and the running app.
- Duplicate both names in the Secret: redundant and confusing.

### 3. Configurable CORS Origins

**Decision**: Update `backend/main.py` to read `CORS_ORIGINS` (comma-separated) from the environment with a default of `http://localhost:3000`, and supply `CORS_ORIGINS` through the ConfigMap.

**Rationale**: The frontend is served from a dynamic Minikube URL (e.g., `http://192.168.x.x:3xxxx`), which the currently hardcoded origin list would reject, breaking all browser calls. Making it config is a small, safe wiring change that satisfies spec FR-006 (allowed origins as non-sensitive config).

**Alternatives considered**:
- Wildcard `allow_origins=["*"]`: not usable with `allow_credentials=True` (CORS spec) and weakens security.
- Keep the hardcoded list: silently breaks the deployed frontend.

### 4. Frontend API Base URL (Build-Time Inlining)

**Decision**: The frontend Dockerfile accepts `NEXT_PUBLIC_API_BASE_URL` as a build `ARG` and exports it as a build-time `ENV` so Next.js inlines it at build time. Update `frontend/src/lib/api.ts` to prefer `NEXT_PUBLIC_API_BASE_URL`, falling back to `NEXT_PUBLIC_API_URL`, then `http://localhost:8000`.

**Rationale**: The feature brief names `NEXT_PUBLIC_API_BASE_URL`, while the existing code reads `NEXT_PUBLIC_API_URL`. Next.js only inlines `NEXT_PUBLIC_*` at build time, so the value must be a Docker build arg. A one-line compatibility alias keeps both variable names valid and preserves local development behavior.

**Alternatives considered**:
- Only use the existing `NEXT_PUBLIC_API_URL` name: ignores the explicitly required variable name.
- Server-side runtime env resolution: `NEXT_PUBLIC_*` cannot be read at runtime without a server-side wrapper; the browser bundle is fixed at build time.

### 5. Database Persistence for the Local Deployment

**Decision**: Use the existing external PostgreSQL (Neon) connection string injected through the Secret (`DATABASE_URL` → `NEON_DB_URL`), preserving current behavior and data. For environments with no external database, a SQLite file-based fallback is supported by setting the connection string to a SQLite URL; this option is documented in `docs/LOCAL_DEPLOYMENT.md` and `values-dev.yaml`.

**Rationale**: The required Helm structure includes no in-cluster PostgreSQL manifest, the existing app already targets PostgreSQL via SQLModel, and the migration Job must run against the same store. External PostgreSQL provides guaranteed persistence across restarts with zero schema work. SQLite keeps a zero-dependency path for offline evaluation.

**Alternatives considered**:
- In-cluster PostgreSQL StatefulSet with PVC: requires templates and volume management not present in the required structure; heavier than needed for a local single-node cluster.
- Pure SQLite default: abandons the existing Neon PostgreSQL integration and requires a code path change.

### 6. HPA Readiness in Minikube

**Decision**: Enable the Minikube `metrics-server` addon (`minikube addons enable metrics-server`) before validating the HPA. The `hpa.yaml` template targets average CPU utilization (default 70%) on the backend, bounded by `minReplicas` (1) and `maxReplicas` (5), all overridable via `values.yaml`.

**Rationale**: Kubernetes HPA requires aggregated node/pod metrics from metrics-server; without it the HPA reports `Unknown` and never scales. Enabling the addon is the documented Minikube path and satisfies spec FR-010.

**Alternatives considered**:
- Skip HPA locally and only include the manifest: leaves FR-010 unverifiable.
- External metrics pipeline (Prometheus + custom metrics API): overkill for the local deployment phase.

### 7. Voice Input (Mic) Requires a Secure Context

**Decision**: Browser mic access via `getUserMedia` requires a secure context (HTTPS or `localhost`). Plain `http://<minikube-ip>:<nodeport>` is not a secure context, so voice testing is documented via `kubectl port-forward svc/todo-frontend-service 3000:3000 -n todo-app` and opening `http://localhost:3000`.

**Rationale**: Guarantees mic (voice input) works in Chrome/Firefox without TLS setup, keeping the "voice input functions" acceptance criterion achievable in the local phase.

**Alternatives considered**:
- Ingress with self-signed TLS: browser certificate warnings and extra setup with no benefit locally.
- Skip voice verification: violates the spec acceptance criteria.

### 8. Ingress vs NodePort Access

**Decision**: Ship both. `service-frontend.yaml` is a NodePort on port 3000 (documented primary access via `minikube service todo-frontend-service -n todo-app`). `ingress.yaml` routes `/api` to the backend service and `/` to the frontend service, gated by `values.ingress.enabled` (requires `minikube addons enable ingress`), enabled by default in `values-prod.yaml`.

**Rationale**: Spec FR-005 requires correct routing of service-layer vs. UI traffic; the Ingress satisfies it when enabled. NodePort matches the feature brief's verification steps with the least setup.

**Alternatives considered**:
- Ingress-only access: requires the ingress addon and host-header handling before anything works.
- LoadBalancer service type: depends on `minikube tunnel`, an extra long-running process.

### 9. AIOps Tooling (`docker ai`, `kubectl-ai`, `kagent`)

**Decision**: `docker ai "Build container for FastAPI backend"`, `kubectl-ai "deploy todo frontend with 2 replicas in namespace todo-app"`, and `kagent "analyze cluster health and resource consumption"` are documented in `docs/LOCAL_DEPLOYMENT.md` as optional assistive commands. The deployment must succeed without them (spec FR-016).

**Rationale**: These tools are productivity aids; making the deployment depend on them would make it fragile and non-reproducible.

**Alternatives considered**:
- Require an AIOps tool for deployment: violates FR-016 and portability.

## Dependencies & Compatibility

| Dependency | Version | Purpose | Compatible With |
|------------|---------|---------|-----------------|
| Docker Desktop | 24+ | Container builds, Minikube driver | Windows |
| Minikube | 1.33+ | Local single-node cluster | `--driver=docker` |
| kubectl | 1.28+ | Cluster control | Minikube cluster |
| Helm | 3.14+ | Chart packaging/install | Kubernetes 1.28+ |
| python:3.11-slim | base image | Backend runtime | FastAPI/uvicorn |
| node:18-alpine | base image | Frontend build + serve | Next.js 14.2.2 |
| metrics-server addon | Minikube addon | HPA metrics | Kubernetes 1.28+ |
| ingress-nginx addon | Minikube addon | Ingress controller | Kubernetes 1.28+ |

## Security & Isolation

- Secrets (database connection string, Groq API key, auth secret) live only in Kubernetes Secret objects (base64-encoded); they are never committed in plain text and never written to application logs.
- `imagePullPolicy: IfNotPresent` prevents pulling unexpected tags for local images.
- Existing JWT-authenticated, `user_id`-scoped endpoints are deployed unchanged; no new data endpoints are introduced.
- No TLS in this phase; voice-input verification uses the `localhost` port-forward path to obtain a secure context.
