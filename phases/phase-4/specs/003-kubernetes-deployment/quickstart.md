# Quickstart: Local Kubernetes Deployment

**Created**: 2026-08-01 | **Feature**: 003-kubernetes-deployment

## Prerequisites

- Docker Desktop (running), Minikube, Helm v3, kubectl
- A database connection string (existing Neon PostgreSQL URL) and a Groq API key

## 1. Start Minikube

```bash
minikube start --driver=docker
minikube addons enable metrics-server   # required for HPA
```

## 2. Build and load images

```bash
docker build -t todo-backend:v1 -f backend/Dockerfile backend/
docker build -t todo-frontend:v1 --build-arg NEXT_PUBLIC_API_BASE_URL=http://$(minikube ip):30080 -f frontend/Dockerfile frontend/

minikube image load todo-backend:v1 todo-frontend:v1
```

> The frontend build arg must be the URL the browser will use to reach the backend (adjust the NodePort if it differs).

## 3. Configure and install

Create a `helm/todo-app/values-local.yaml` (or set env vars) providing the secret values:

```yaml
secret:
  databaseUrl: "postgresql://user:pass@host:5432/db"
  groqApiKey: "gsk_..."
  betterAuthSecret: "change-me"
```

Install:

```bash
helm lint ./helm/todo-app
helm install todo-app ./helm/todo-app -n todo-app --create-namespace -f helm/todo-app/values-local.yaml
```

## 4. Verify

```bash
kubectl get all -n todo-app
helm status todo-app -n todo-app
minikube service todo-app-frontend -n todo-app   # opens the UI in the browser
```

## 5. Full walkthrough

See [docs/LOCAL_DEPLOYMENT.md](../../docs/LOCAL_DEPLOYMENT.md) for the complete step-by-step guide including troubleshooting, environment overrides, AIOps commands, and voice-input testing.
