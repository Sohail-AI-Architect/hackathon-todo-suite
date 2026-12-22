# Phase 5 Quickstart — Event-Driven Architecture & Dapr Deployment

**Branch**: `004-dapr-event-driven-deployment` | **Date**: 2026-08-03 | **Spec**: [spec.md](./spec.md)

Run the full Phase 5 pipeline: install Dapr, build images, apply Dapr components, deploy the Helm chart, and verify `2/2` Ready + 4 Active components.

## Prerequisites

Same as Phase 4 (Docker Desktop, Minikube, kubectl, Helm 3.14+), plus:

```bash
dapr --version          # dapr CLI v1.15+ (install from https://dapr.io)
```

Verify the local cluster is running:

```bash
minikube status
kubectl cluster-info
```

## 1. Install the Dapr runtime (once per cluster)

```bash
dapr init -k
kubectl get pods -n dapr-system -w    # all dapr-* pods Running/Ready
```

## 2. Start Minikube (if not already) and build images

```bash
minikube start --driver=docker
minikube addons enable metrics-server   # HPA (unchanged from Phase 4)

docker build -t todo-backend:v1 -f backend/Dockerfile backend/
docker build -t todo-frontend:v1 --build-arg NEXT_PUBLIC_API_BASE_URL=http://<minikube-ip>:30080 \
  -f frontend/Dockerfile frontend/
docker build -t todo-ws-sync:v1 -f ws-sync/Dockerfile ws-sync/
docker build -t todo-worker:v1 -f workers/Dockerfile workers/

minikube image load todo-backend:v1 todo-frontend:v1 todo-ws-sync:v1 todo-worker:v1
```

## 3. Apply Dapr components (Execution Step 1 + 3)

Create the four component files in `./dapr/components/` (exact content in plan.md §1), then:

```bash
kubectl apply -f dapr/components/ -n todo-app
```

> The namespace `todo-app` is created by the Helm chart in Step 5; if it does not exist yet, run `kubectl create namespace todo-app` first, or re-apply after install (apply is idempotent).

## 4. Validate the chart (Execution Step 2)

```bash
helm lint ./helm/todo-app
helm template todo-app ./helm/todo-app -f ./helm/todo-app/values-dev.yaml
```

Confirm from the rendered output: backend has `dapr.io/app-port: "8000"`, ws-sync has `"8080"`, and **none** of audit/notification/recurring render a `dapr.io/app-port` annotation:

```bash
helm template todo-app ./helm/todo-app -f ./helm/todo-app/values-dev.yaml | grep -n "dapr.io/app-port"
```

## 5. Deploy with Helm (Execution Step 4)

Provide real secrets via an untracked `values-local.yaml` (or `--set`), then install:

```bash
helm upgrade --install todo-app ./helm/todo-app -n todo-app --create-namespace \
  -f ./helm/todo-app/values-dev.yaml -f ./helm/todo-app/values-local.yaml
```

## 6. Rollout & verify (Execution Step 5)

```bash
kubectl rollout restart deployment -n todo-app
kubectl get pods -n todo-app -w
```

Expected steady state (zero crash loops):

| Deployment | Replicas | Ready |
|---|---|---|
| backend | 2 | 2/2 |
| frontend | 1 | 1/1 |
| ws-sync | 2 | 2/2 |
| audit | 2 | 2/2 |
| notification | 2 | 2/2 |
| recurring | 2 | 2/2 |

Dapr components must all be **Active**:

```bash
kubectl get components.dapr.io -n todo-app
# NAME            AGE   STATUS
# pubsub          1m    Active
# statestore      1m    Active
# secretstores    1m    Active
# job-scheduler   1m    Active
```

## 7. Event-flow smoke test

```bash
# Backend logs show publishes
kubectl logs deploy/todo-app-backend -n todo-app | grep "publish task.created"

# After creating a task in the UI: audit + notification rows appear in PostgreSQL,
# and connected browsers receive the ws-sync broadcast.
kubectl logs deploy/todo-app-audit -n todo-app
kubectl logs deploy/todo-app-notification -n todo-app
kubectl logs deploy/todo-app-ws-sync -n todo-app
```

Recurring: create a task with recurrence `Daily`; within ~1 minute the recurring worker inserts the next instance (`kubectl logs deploy/todo-app-recurring -n todo-app`).

## 8. Access the app

```bash
minikube service todo-app-frontend -n todo-app
```

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Worker pods stuck < 2/2 | `dapr.io/app-port` accidentally present, or Dapr not installed | Remove the annotation; confirm `dapr init -k` pods healthy |
| Components not Active | components applied before namespace existed | `kubectl apply -f dapr/components/ -n todo-app` again |
| `ImagePullBackOff` | images not loaded | `minikube image load todo-ws-sync:v1 todo-worker:v1` |
| Backend events not published | Dapr sidecar not on backend | Verify `dapr.io/enabled: "true"` on backend; check `dapr-operator` health |
| Workers don't receive events | pubsub component missing/Redis down | `kubectl get components.dapr.io -n todo-app`; `kubectl get pods -n todo-app -l app.kubernetes.io/name=todo-app` for Redis |

## Cleanup

```bash
helm uninstall todo-app -n todo-app
kubectl delete namespace todo-app
# keep Dapr: dapr uninstall -k   (only when fully done)
```
