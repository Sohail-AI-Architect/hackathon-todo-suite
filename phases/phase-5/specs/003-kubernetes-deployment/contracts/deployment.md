# Deployment Contract: Local Kubernetes Deployment

**Created**: 2026-08-01 | **Feature**: 003-kubernetes-deployment

This document is the contract between the application and the Kubernetes deployment. It defines the runtime environment the application expects, the probe endpoints, service/ports, routing rules, and image/build contract. No new REST endpoints are introduced; existing endpoints and behavior are deployed unchanged.

## 1. Runtime Environment Contract

### Backend container (port 8000)

| Container env var | Source | Purpose |
|-------------------|--------|---------|
| `NEON_DB_URL` | Secret key `DATABASE_URL` | SQLModel engine URL (PostgreSQL or SQLite fallback) |
| `GROQ_API_KEY` | Secret key `GROQ_API_KEY` | Groq LLM provider key |
| `BETTER_AUTH_SECRET` | Secret key `BETTER_AUTH_SECRET` | JWT/auth signing secret |
| `OPENAI_API_KEY` | Secret key `OPENAI_API_KEY` | Reserved (spec key) |
| `CORS_ORIGINS` | ConfigMap | Comma-separated allowed origins (read by `main.py`) |
| `DATABASE_PORT` | ConfigMap | Informational database port |
| `LOG_LEVEL` | ConfigMap | Backend logging level |

### Frontend container (port 3000)

| Env var | Source | Purpose |
|---------|--------|---------|
| `NEXT_PUBLIC_API_BASE_URL` | Docker build ARG | Base URL of the backend service, inlined at build time |

## 2. Probe Contract

| Probe | Endpoint | Success | Purpose |
|-------|----------|---------|---------|
| Backend readiness | `GET /health` | HTTP 200, body `{"status":"ok"}` | Remove pod from service endpoints |
| Backend liveness | `GET /health` | HTTP 200 | Restart unhealthy pod |
| Frontend readiness | `GET /` | HTTP 200 | Serve traffic to ready pod |

## 3. Service & Port Contract

| Resource | Type | ClusterPort | NodePort/TargetPort | Selector |
|----------|------|-------------|---------------------|----------|
| `todo-app-backend` | ClusterIP | 8000 | → 8000 | `app: todo-backend` |
| `todo-app-frontend` | NodePort | 3000 | → 3000 | `app: todo-frontend` |

## 4. Ingress Routing Contract (values-gated)

| Path | Backend service | Port |
|------|-----------------|------|
| `/api` | `todo-app-backend` | 8000 |
| `/` | `todo-app-frontend` | 3000 |

Rule: requests under `/api/*` are handled by the service layer; all other traffic goes to the user interface (spec FR-005).

## 5. Image & Build Contract

| Image | Tag | Build command | Exposes |
|-------|-----|---------------|---------|
| `todo-backend` | `v1` | `docker build -t todo-backend:v1 -f backend/Dockerfile backend/` | 8000 (uvicorn `main:app --host 0.0.0.0`) |
| `todo-frontend` | `v1` | `docker build -t todo-frontend:v1 --build-arg NEXT_PUBLIC_API_BASE_URL=http://<backend-url> -f frontend/Dockerfile frontend/` | 3000 (Next.js standalone server) |

`imagePullPolicy: IfNotPresent` (images loaded directly into the Minikube node).

## 6. Deployment Contract

- Install: `helm install todo-app ./helm/todo-app -n todo-app --create-namespace` (or `helm upgrade --install` for updates).
- Namespace: `todo-app` (created and owned by the chart).
- Backend replicas default 2; frontend default 1; HPA bounds default min 1 / max 5 on CPU 70%.
- Migration Job is idempotent and safe to re-run.

## 7. Verification Contract

- `kubectl get all -n todo-app` → all resources present, backend 2/2 Ready, frontend 1/1 Ready.
- `helm status todo-app -n todo-app` → deployed successfully.
- `minikube service todo-app-frontend -n todo-app` → UI reachable in browser.
- For mic (voice) testing: `kubectl port-forward svc/todo-app-frontend 3000:3000 -n todo-app` → open `http://localhost:3000` (secure context).
- Existing application contracts (task CRUD, conversations, chat) are unchanged and covered by their original contract docs in `specs/002-ai-todo-chatbot/contracts/`.
