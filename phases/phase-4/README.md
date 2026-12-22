# Phase 4 — Cloud-Native Deployment on Kubernetes

Packages the Phase 3 application into container images and ships it to
Kubernetes with a production-shaped Helm chart: health probes, autoscaling,
ingress, resource limits and environment-specific values.

## Features

- Multi-stage Dockerfiles for the FastAPI backend and Next.js frontend.
- A single Helm v3 chart (`helm/todo-app`) covering Deployments, Services,
  ConfigMap, Secret, HPA, Ingress, a migration Job and namespace provisioning.
- Dev and prod value overlays (`values-dev.yaml`, `values-prod.yaml`) with
  secret-free defaults; real credentials come from an untracked `values-local.yaml`.
- A guided local deployment walkthrough for Minikube (Docker driver, metrics
  server and ingress addons, image loading, verification and troubleshooting).

## Stack

| Layer | Choice |
| --- | --- |
| Containers | Docker (multi-stage builds) |
| Orchestration | Kubernetes, Helm 3.14+ |
| Local cluster | Minikube with `metrics-server` and `ingress` addons |
| App | FastAPI backend + Next.js frontend from Phase 3 |

## Quick start (local cluster)

```bash
# From phases/phase-4
minikube start --driver=docker
minikube addons enable metrics-server
minikube addons enable ingress

docker build -t todo-backend:v1 -f backend/Dockerfile backend/
docker build -t todo-frontend:v1 -f frontend/Dockerfile frontend/
minikube image load todo-backend:v1 todo-frontend:v1

# Create an untracked helm/todo-app/values-local.yaml with the secret values,
# then install:
helm upgrade --install todo-app ./helm/todo-app -n todo-app --create-namespace \
  -f helm/todo-app/values-local.yaml

kubectl get pods,svc,ingress -n todo-app
```

Secret values belong in the untracked `helm/todo-app/values-local.yaml`
(gitignored) or in `--set` flags. `values-dev.yaml` and `values-prod.yaml`
contain empty or `CHANGE_ME_*` placeholders only.

## Tests and checks

```bash
# App-level checks
cd phases/phase-4/frontend
npm run typecheck && npm run lint && npm test && npm run build

# Helm rendering (fails if placeholders leak into prod output)
helm lint helm/todo-app
helm template todo-app ./helm/todo-app -f helm/todo-app/values-prod.yaml >/dev/null
```

## Docs and specs

- Full deployment guide: [`docs/LOCAL_DEPLOYMENT.md`](docs/LOCAL_DEPLOYMENT.md)
- Kubernetes spec: [`specs/003-kubernetes-deployment/`](specs/003-kubernetes-deployment/)
- Raw manifests used for the cluster walkthrough: [`006-phase-4-kubernetes/`](006-phase-4-kubernetes/)
- Previous step: [`../phase-3/`](../phase-3/) · Next step: [`../phase-5/`](../phase-5/)
