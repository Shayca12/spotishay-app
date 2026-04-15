# SpotiShay Helm Chart

This chart deploys the **SpotiShay** full-stack application (Backend + Frontend) on Kubernetes using Helm.  
It supports three environments: **dev**, **qa**, and **prod**.

> **Repo:** `spotishay-app`  
> **Chart path:** `helm/spotishay`

---

## Architecture

```
                          ┌─────────────────────────────────┐
                          │         Kubernetes Cluster       │
                          │                                  │
  Browser ──► Ingress-NGINX ──► Frontend (Nginx)            │
                          │          │                       │
                          │          │ /api/*  upstream      │
                          │          ▼                       │
                          │    Service: "backend"            │
                          │          │                       │
                          │          ▼                       │
                          │    Backend (Flask)               │
                          │          │                       │
                          │          ▼                       │
                          │  mongodb.database.svc (ClusterIP)│
                          └─────────────────────────────────┘
```

---

## What Gets Deployed

| Resource | Description |
|---|---|
| `Deployment` (backend) | Flask API server |
| `Deployment` (frontend) | Nginx serving the static React app |
| `Service` (backend) | ClusterIP on port 5000 |
| `Service` (frontend) | ClusterIP on port 80 |
| `Service` (backend-alias) | ClusterIP named `backend` — required by Nginx upstream |
| `Ingress` | NGINX Ingress rule per environment host |
| `Secret` (mongodb) | References existing `mongodb-credentials` secret |
| `Secret` (app) | References existing `spotishay-app-secrets` secret |
| `ServiceMonitor` | Exposes backend metrics to Prometheus |

---

## Prerequisites

- Kubernetes cluster running (Docker Desktop)
- [Ingress-NGINX](https://kubernetes.github.io/ingress-nginx/) installed
- MongoDB deployed in namespace `database` (see `spotishay-gitops/infra/mongodb`)
- Docker Hub images available:
  - `shayca6/spotishay-backend:<tag>`
  - `shayca6/spotishay-frontend:<tag>`
- Helm 3.x installed

---

## Namespaces

Create the three environment namespaces:

```bash
kubectl create namespace dev  --dry-run=client -o yaml | kubectl apply -f -
kubectl create namespace qa   --dry-run=client -o yaml | kubectl apply -f -
kubectl create namespace prod --dry-run=client -o yaml | kubectl apply -f -
```

---

## Secrets Setup

### MongoDB credentials

The Backend reads `MONGO_URI` from a Kubernetes Secret named `mongodb-credentials`.  
Create it in each namespace:

```bash
# DEV
kubectl -n dev create secret generic mongodb-credentials \
  --from-literal=MONGO_URI="mongodb://spotiuser:<PASSWORD>@mongodb.database.svc.cluster.local:27017/spotishay?authSource=spotishaydb" \
  --dry-run=client -o yaml | kubectl apply -f -

# QA
kubectl -n qa create secret generic mongodb-credentials \
  --from-literal=MONGO_URI="mongodb://spotiuser:<PASSWORD>@mongodb.database.svc.cluster.local:27017/spotishay?authSource=spotishaydb" \
  --dry-run=client -o yaml | kubectl apply -f -

# PROD
kubectl -n prod create secret generic mongodb-credentials \
  --from-literal=MONGO_URI="mongodb://spotiuser:<PASSWORD>@mongodb.database.svc.cluster.local:27017/spotishay?authSource=spotishaydb" \
  --dry-run=client -o yaml | kubectl apply -f -
```

> The database name in the URI is `spotishay`.

### Application secrets

The Backend also reads JWT and Spotify/Gemini API keys from a Secret named `spotishay-app-secrets`:

```bash
kubectl -n dev create secret generic spotishay-app-secrets \
  --from-literal=JWT_SECRET="<jwt_secret>" \
  --from-literal=SPOTIFY_CLIENT_ID="<spotify_client_id>" \
  --from-literal=SPOTIFY_CLIENT_SECRET="<spotify_client_secret>" \
  --from-literal=GEMINI_API_KEY="<gemini_api_key>" \
  --dry-run=client -o yaml | kubectl apply -f -
```

Repeat for `qa` and `prod` namespaces.

---

## Ingress Hosts

Each environment exposes a different host via Ingress:

| Environment | Host |
|---|---|
| dev | `app-dev.local` |
| qa | `app-qa.local` |
| prod | `app.local` |

Add to `C:\Windows\System32\drivers\etc\hosts`:

```text
127.0.0.1  app-dev.local
127.0.0.1  app-qa.local
127.0.0.1  app.local
```

---

## Install / Upgrade

### DEV

```bash
helm upgrade --install spotishay-dev helm/spotishay \
  -n dev \
  -f helm/spotishay/values-dev.yaml
```

### QA

```bash
helm upgrade --install spotishay-qa helm/spotishay \
  -n qa \
  -f helm/spotishay/values-qa.yaml
```

### PROD

```bash
helm upgrade --install spotishay-prod helm/spotishay \
  -n prod \
  -f helm/spotishay/values-prod.yaml
```

---

## Values Structure

The chart uses a base `values.yaml` overridden by environment-specific files:

```
helm/spotishay/
├── Chart.yaml
├── values.yaml          # base defaults
├── values-dev.yaml      # dev overrides (image tags, resources, host)
├── values-qa.yaml       # qa overrides
├── values-prod.yaml     # prod overrides
└── templates/
    ├── backend-deployment.yaml
    ├── backend-service.yaml
    ├── backend-alias-service.yaml   # Service named "backend" for Nginx upstream
    ├── backend-servicemonitor.yaml  # Prometheus ServiceMonitor
    ├── frontend-deployment.yaml
    ├── frontend-service.yaml
    ├── ingress.yaml
    ├── secret-mongodb.yaml
    └── secret-app.yaml
```

Key values per environment:

```yaml
namespace: dev          # target namespace
image:
  backend:
    repository: shayca6/spotishay-backend
    tag: main-d9f5563   # updated by Jenkins CI on each build
  frontend:
    repository: shayca6/spotishay-frontend
    tag: main-d9f5563
ingress:
  enabled: true
  host: app-dev.local
resources:
  backend:
    requests: { cpu: 200m, memory: 256Mi }
    limits:   { cpu: 500m, memory: 512Mi }
  frontend:
    requests: { cpu: 100m, memory: 128Mi }
    limits:   { cpu: 300m, memory: 256Mi }
```

---

## GitOps Deployment (ArgoCD)

In production flow, image tags are **not set manually**. Jenkins CI builds the image, updates `values.yaml` in `spotishay-gitops`, and ArgoCD picks up the change automatically.

ArgoCD Application manifest: `spotishay-gitops/infra/argocd/apps/spotishay/<env>/application.yaml`

The Application uses a **multi-source** pattern:
- **Source 1**: `spotishay-app` repo — Helm chart at `helm/spotishay`
- **Source 2**: `spotishay-gitops` repo — environment `values.yaml` files

---

## Verification

### Pod status

```bash
kubectl get pods -n dev
kubectl get pods -n qa
kubectl get pods -n prod
```

### Ingress

```bash
kubectl get ingress -n dev
kubectl get ingress -n qa
kubectl get ingress -n prod
```

### Services (verify backend alias exists)

```bash
kubectl get svc -n dev
```

Expected: services named `spotishay-dev-backend`, `spotishay-dev-frontend`, and `backend` (alias).

### Backend health

```bash
curl http://app-dev.local/healthz
# Expected: {"status": "ok"}
```

### ServiceMonitor (Prometheus)

```bash
kubectl get servicemonitor -n dev
```

---

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Backend pod `0/1 Ready` | readinessProbe failing | Health endpoint is `/healthz`, not `/health` |
| Frontend `CrashLoopBackOff` — `host not found in upstream "backend"` | Missing alias Service | Verify `backend-alias-service.yaml` is applied |
| `ImagePullBackOff` | Image tag not found in registry | Check tag exists in Docker Hub |
| ArgoCD `OutOfSync` | `values.yaml` in gitops repo not updated | Verify Jenkins CI promote stage ran successfully |

---

## Uninstall

```bash
helm uninstall spotishay-dev  -n dev
helm uninstall spotishay-qa   -n qa
helm uninstall spotishay-prod -n prod
```

> Namespaces and Secrets are **not** deleted automatically.

---

Managed as part of SELA 1119 Final DevOps Project.
