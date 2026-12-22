# Local Deployment Guide: Cloud Native Todo Chatbot

Deploy the Todo AI Chatbot (FastAPI backend + Next.js frontend) to a local Minikube Kubernetes cluster using Helm v3. This guide covers environment setup, containerization, Helm packaging, deployment, verification, and optional AIOps tooling.

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Start Minikube](#2-start-minikube)
3. [Build Container Images](#3-build-container-images)
4. [Configure Secrets & Values](#4-configure-secrets--values)
5. [Deploy with Helm](#5-deploy-with-helm)
6. [Verify Deployment](#6-verify-deployment)
7. [Access the Application](#7-access-the-application)
8. [Environment Overrides (dev / prod)](#8-environment-overrides-dev--prod)
9. [Recovery, Scaling & AIOps](#9-recovery-scaling--aiops)
10. [Troubleshooting](#10-troubleshooting)

---

## 1. Prerequisites

| Tool | Version | Purpose |
|------|---------|---------|
| Docker Desktop | 24+ | Container builds; Minikube driver |
| Minikube | 1.33+ | Local single-node cluster |
| kubectl | 1.28+ | Cluster control |
| Helm | 3.14+ | Chart packaging/install |

Verify:

```bash
docker --version
minikube version
kubectl version --client
helm version
```

You also need:

- A **database connection string** (existing Neon PostgreSQL URL) — supplied via a Kubernetes Secret.
- A **Groq API key** (`GROQ_API_KEY`) — supplied via a Kubernetes Secret.
- A **Better Auth secret** (`BETTER_AUTH_SECRET`) — any long random string, supplied via a Kubernetes Secret.

> Secrets are never committed in plain text. Provide them at install time via `--set` or an untracked `values-local.yaml` (see [Configure Secrets](#4-configure-secrets--values)).

## 2. Start Minikube

```bash
minikube start --driver=docker

# Addons required later for autoscaling (HPA) and ingress routing:
minikube addons enable metrics-server
minikube addons enable ingress
```

Check cluster status:

```bash
kubectl cluster-info
```

## 3. Build Container Images

Build both images locally, then load them directly into the Minikube node (no registry required):

```bash
# Backend: FastAPI on port 8000
docker build -t todo-backend:v1 -f backend/Dockerfile backend/

# Frontend: Next.js on port 3000.
# NEXT_PUBLIC_API_BASE_URL must be the URL the BROWSER will use to reach the
# backend. With the default NodePort it is http://<minikube-ip>:30080
# (obtain the actual URL with `minikube service todo-app-frontend -n todo-app --url`).
docker build -t todo-frontend:v1 \
  --build-arg NEXT_PUBLIC_API_BASE_URL=http://<minikube-ip>:30080 \
  -f frontend/Dockerfile frontend/

# Load into Minikube so `imagePullPolicy: IfNotPresent` finds them locally
minikube image load todo-backend:v1 todo-frontend:v1
```

> **Alternative**: point your shell at the Minikube Docker daemon and build directly:
> ```bash
> eval $(minikube docker-env)
> docker build -t todo-backend:v1 -f backend/Dockerfile backend/
> ```
> Note: `minikube image load` is preferred because it keeps the build reproducible outside the cluster.

## 4. Configure Secrets & Values

Create an untracked `helm/todo-app/values-local.yaml` with the real secret values (and any non-sensitive overrides):

```yaml
secret:
  databaseUrl: "postgresql://user:password@host:5432/todoapp"
  groqApiKey: "gsk_your_api_key"
  betterAuthSecret: "some-long-random-secret"
  # openaiApiKey: ""   # reserved; not consumed by the app

config:
  corsOrigins: "http://localhost:3000,http://localhost:30080"
  logLevel: "info"
```

The chart encodes these into a Kubernetes Secret (`b64enc`). The deployment maps the Secret key `DATABASE_URL` to the backend container's `NEON_DB_URL` variable.

## 5. Deploy with Helm

Lint and validate the chart:

```bash
helm lint ./helm/todo-app
helm template todo-app ./helm/todo-app -f helm/todo-app/values-local.yaml
```

Install (or upgrade) the release:

```bash
helm upgrade --install todo-app ./helm/todo-app \
  -n todo-app --create-namespace \
  -f helm/todo-app/values-local.yaml
```

`--create-namespace` creates the `todo-app` namespace (the chart also declares it).

## 6. Verify Deployment

```bash
# Status of the Helm release
helm status todo-app -n todo-app

# All resources in the namespace
kubectl get all -n todo-app

# Pods should show backend 2/2 Ready and frontend 1/1 Ready
kubectl get pods -n todo-app -w
```

Confirm services, ConfigMap and Secret:

```bash
kubectl get svc,configmap,secret -n todo-app
```

If the migration Job is enabled it runs once and completes idempotently:

```bash
kubectl get jobs -n todo-app
```

## 7. Access the Application

Open the UI in your default browser:

```bash
minikube service todo-app-frontend -n todo-app
```

Or get the URL:

```bash
minikube service todo-app-frontend -n todo-app --url
```

The frontend is served at that URL and reaches the backend ClusterIP service (`todo-app-backend:8000`) for all `/api/*` requests.

> **Voice input (Mic)**: browsers only allow microphone access on a secure context (HTTPS or `localhost`). Plain `http://<minikube-ip>:<nodeport>` is not a secure context, so for voice testing use a port-forward and open `http://localhost:3000`:
> ```bash
> kubectl port-forward svc/todo-app-frontend 3000:3000 -n todo-app
> # open http://localhost:3000
> ```

## 8. Environment Overrides (dev / prod)

The same chart deploys to different environments with only settings differing.

**Development** (`helm/todo-app/values-dev.yaml`): reduced resources, `LOG_LEVEL: debug`, ingress disabled.

```bash
helm upgrade --install todo-app ./helm/todo-app -n todo-app --create-namespace \
  -f helm/todo-app/values-dev.yaml -f helm/todo-app/values-local.yaml
```

**Production-like** (`helm/todo-app/values-prod.yaml`): 3 backend replicas, `LOG_LEVEL: info`, ingress enabled.

```bash
helm upgrade --install todo-app ./helm/todo-app -n todo-app --create-namespace \
  -f helm/todo-app/values-prod.yaml -f helm/todo-app/values-local.yaml
```

Preview what will be rendered for each environment without applying:

```bash
helm template todo-app ./helm/todo-app -f helm/todo-app/values-dev.yaml
helm template todo-app ./helm/todo-app -f helm/todo-app/values-prod.yaml
```

Verify no cross-environment leakage and no plain-text secrets in rendered output:

```bash
helm template todo-app ./helm/todo-app -f helm/todo-app/values-prod.yaml | grep -i "CHANGE_ME\|gsk_" || echo "OK: no plaintext secrets"
```

## 9. Recovery, Scaling & AIOps

### Automatic recovery

Deployments define liveness + readiness probes on `GET /health` (backend) and `/` (frontend). Delete a pod and the Deployment restarts it automatically:

```bash
kubectl delete pod -n todo-app -l app=todo-backend
kubectl get pods -n todo-app -w    # new pod reaches Running/Ready within ~60s
```

### Autoscaling

The chart includes a HorizontalPodAutoscaler (backend, CPU target 70%, min 1 / max 5). It requires the `metrics-server` addon (enabled in [Step 2](#2-start-minikube)):

```bash
kubectl get hpa -n todo-app
kubectl top pods -n todo-app
```

Generate load to observe scaling out, then stop to observe scaling back in.

### AIOps assistive commands (optional)

These tools are productivity aids; the deployment does not depend on them.

```bash
# Docker AI (Gordon) - build assistance
docker ai "Build container for FastAPI backend"

# kubectl-ai - natural-language deployments/scaling
kubectl-ai "deploy todo frontend with 2 replicas in namespace todo-app"
kubectl-ai "scale todo-app backend deployment to 4 replicas in namespace todo-app"

# kagent - cluster health & resource analysis
kagent "analyze cluster health and resource consumption"
```

## 10. Troubleshooting

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| Pod stuck `ImagePullBackOff` | Image not loaded into Minikube | `minikube image load todo-backend:v1 todo-frontend:v1` |
| Backend CrashLoopBackOff | Secret value missing/empty | Verify `kubectl get secret todo-app-secret -n todo-app`; provide `DATABASE_URL`, `GROQ_API_KEY`, `BETTER_AUTH_SECRET` |
| Browser calls to backend fail | CORS origin not allowed | Add the frontend URL to `config.corsOrigins` and re-install |
| HPA shows `<unknown>` | metrics-server not enabled | `minikube addons enable metrics-server` |
| Mic button does not work | Non-secure context | Use `kubectl port-forward` and open `http://localhost:3000` |
| Port already in use | NodePort collision | Change `service.frontend.port`/remove pinned NodePort; get URL via `minikube service --url` |
| Frontend API URL wrong | Build arg not set for the browser-reachable URL | Rebuild `todo-frontend:v1` with the correct `NEXT_PUBLIC_API_BASE_URL` and re-load |

### Cleanup

```bash
helm uninstall todo-app -n todo-app
minikube stop
```
