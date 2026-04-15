# SpotiShay — Final DevOps Project (SELA 1119)

> **Educational project only — not a commercial product.**
> Built as the final project for the SELA 1119 DevOps course, demonstrating an end-to-end DevOps workflow on a Spotify-inspired music streaming application.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Architecture](#architecture)
3. [Tech Stack](#tech-stack)
4. [Repository Structure](#repository-structure)
5. [Application Features](#application-features)
6. [API Reference](#api-reference)
7. [Local Development](#local-development)
8. [Environment Variables](#environment-variables)
9. [Running Tests](#running-tests)
10. [CI/CD Pipelines](#cicd-pipelines)
11. [Helm Chart](#helm-chart)
12. [Monitoring](#monitoring)
13. [Git Workflow](#git-workflow)
14. [Related Repositories](#related-repositories)

---

## Project Overview

**SpotiShay** is a full-stack music streaming web application built with a Python Flask backend and a React (Vite) frontend, backed by MongoDB.  
The application integrates the **Spotify API** for music search and browsing, and **Google Gemini AI** for generating smart playlists based on natural language prompts.

The project demonstrates a complete DevOps lifecycle:

- Source control with Git (feature branches, issues, merge requests)
- Containerization with Docker
- Local orchestration with Docker Compose
- CI with Jenkins (3 separate pipelines)
- GitOps deployment with ArgoCD
- Kubernetes deployment via Helm
- Observability with Prometheus + Grafana

---

## Architecture

```
                         ┌──────────────────────────────────────────┐
                         │              Kubernetes Cluster           │
                         │                                          │
  User ──► Ingress ──►  │  ┌─────────────┐    ┌──────────────────┐ │
                         │  │   Frontend  │    │     Backend      │ │
                         │  │  React/Vite │───►│   Flask (5000)   │ │
                         │  │  Nginx:80   │    │                  │ │
                         │  └─────────────┘    └────────┬─────────┘ │
                         │                              │           │
                         │                    ┌─────────▼─────────┐ │
                         │                    │      MongoDB       │ │
                         │                    │   (from secret)    │ │
                         │                    └───────────────────┘ │
                         └──────────────────────────────────────────┘

  Jenkins CI ──► DockerHub ──► ArgoCD (GitOps) ──► Kubernetes
```

**Flow:**
1. Developer pushes code → Jenkins feature pipeline runs tests & builds images
2. Merge to `main` → Jenkins main pipeline builds, pushes to DockerHub, updates GitOps repo
3. ArgoCD detects the GitOps repo change → deploys to the target environment automatically
4. Promotion to QA/Prod is done manually via the Promote pipeline

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite 6, React Router v7, Axios |
| **Backend** | Python 3.12, Flask 3.1, Gunicorn |
| **Database** | MongoDB 7 (via PyMongo) |
| **Authentication** | JWT (PyJWT) |
| **Music API** | Spotify Web API |
| **AI** | Google Gemini API |
| **Containers** | Docker, Docker Compose |
| **CI** | Jenkins (Kubernetes agents) |
| **CD / GitOps** | ArgoCD |
| **Orchestration** | Kubernetes + Helm 3 |
| **Monitoring** | Prometheus, Grafana |
| **Notifications** | Discord webhook, Email (Jenkins emailext) |

---

## Repository Structure

```
spotishay-app/
├── backend/
│   ├── app/
│   │   ├── config.py              # App configuration (env vars)
│   │   ├── metrics.py             # Prometheus metrics setup
│   │   ├── db/                    # Database repositories (Mongo)
│   │   ├── features/              # Business logic (services)
│   │   │   ├── auth_service.py
│   │   │   ├── playlist_service.py
│   │   │   ├── song_service.py
│   │   │   ├── spotify_service.py
│   │   │   └── ai_service.py
│   │   ├── models/                # Data models
│   │   ├── routes/                # Flask route handlers (Blueprints)
│   │   │   ├── auth.py            # /api/auth/*
│   │   │   ├── songs.py           # /api/songs/*
│   │   │   ├── playlists.py       # /api/playlists/*
│   │   │   ├── ai.py              # /api/ai/*
│   │   │   └── health.py          # /healthz
│   │   └── utils/                 # Utilities (rate limiting, etc.)
│   ├── tests/
│   │   ├── test_auth.py
│   │   ├── test_songs.py
│   │   ├── test_playlists.py
│   │   └── test_ai.py
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── run.py                     # Production entry point
│   └── run_mock.py                # Mock entry point (no DB)
│
├── frontend/
│   ├── src/
│   │   ├── components/            # Reusable UI components
│   │   │   ├── Player.jsx         # Music player bar
│   │   │   ├── Sidebar.jsx        # Navigation sidebar
│   │   │   ├── NowPlaying.jsx     # Current track display
│   │   │   ├── QueuePanel.jsx     # Play queue
│   │   │   ├── AIPlaylistGenerator.jsx
│   │   │   └── ...
│   │   ├── pages/                 # Route-level pages
│   │   │   ├── Home.jsx
│   │   │   ├── Search.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── PlaylistPage.jsx
│   │   │   ├── LikedSongs.jsx
│   │   │   ├── AlbumPage.jsx
│   │   │   ├── ArtistPage.jsx
│   │   │   └── ProfilePage.jsx
│   │   ├── context/               # React Context (global state)
│   │   ├── services/              # API call functions (Axios)
│   │   └── utils/
│   ├── Dockerfile
│   ├── nginx.conf                 # Nginx config for production
│   ├── vite.config.js
│   └── package.json
│
├── helm/
│   └── spotishay/
│       ├── Chart.yaml
│       ├── values.yaml            # Default values
│       ├── values-dev.yaml        # Dev environment overrides
│       ├── values-qa.yaml         # QA environment overrides
│       ├── values-prod.yaml       # Prod environment overrides
│       └── templates/
│           ├── backend-deployment.yaml
│           ├── frontend-deployment.yaml
│           ├── backend-service.yaml
│           ├── frontend-service.yaml
│           ├── backend-servicemonitor.yaml  # Prometheus scrape target
│           ├── ingress.yaml
│           ├── secret-app.yaml
│           └── secret-mongodb.yaml
│
├── docker-compose.yml
├── jenkinsfile.feature            # CI pipeline for feature branches
├── jenkinsfile.main               # CI/CD pipeline for main branch
├── jenkinsfile.promote            # Manual promotion to QA / Prod
└── README.md
```

---

## Application Features

### Authentication
- User registration and login with JWT tokens
- Profile management (display name, avatar upload)
- Rate-limited endpoints (brute-force protection)

### Music Discovery
- **Home page** — Curated browse sections (Pop Hits, Hip Hop, Rock Classics, Chill Vibes)
- **Search** — Full-text search for tracks, artists, and albums via Spotify API
- **Artist page** — Artist profile with top tracks and discography
- **Album page** — Album details with full track listing

### Playlists
- Create, rename, and delete playlists
- Add and remove songs
- View playlist details and track list

### Liked Songs
- Like / unlike any track
- Dedicated "Liked Songs" page

### AI Playlist Generator
- Enter a mood or theme in natural language (e.g. "rainy day coffee shop vibes")
- Google Gemini AI generates song suggestions
- Songs are searched on Spotify and a new playlist is created automatically

### Music Playback
- Full in-browser player (play, pause, next, previous, volume)
- Play queue management
- "Now Playing" panel

### Monitoring
- `/metrics` endpoint exposing Prometheus metrics:
  - `spotishay_http_requests_total` — request count by method/path/status
  - `spotishay_http_request_duration_seconds` — latency histogram
  - `spotishay_http_requests_in_progress` — active requests gauge
  - `spotishay_http_exceptions_total` — unhandled exception counter

---

## API Reference

### Health

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/healthz` | No | Liveness probe |

### Auth — `/api/auth`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/register` | No | Register a new user |
| POST | `/login` | No | Login, returns JWT |
| GET | `/me` | JWT | Get current user info |
| PUT | `/profile` | JWT | Update display name |
| POST | `/avatar` | JWT | Upload profile avatar |
| GET | `/avatar/<user_id>` | No | Fetch user avatar image |

### Songs — `/api/songs`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/spotify/search?q=&type=` | JWT | Search Spotify (tracks/artists/albums) |
| GET | `/spotify/browse` | JWT | Home page genre sections |
| GET | `/spotify/album/<id>` | JWT | Album details |
| GET | `/spotify/artist/<id>` | JWT | Artist details |
| POST | `/<song_id>/like` | JWT | Like a song |
| DELETE | `/<song_id>/like` | JWT | Unlike a song |
| GET | `/liked` | JWT | Get all liked songs |
| GET | `/liked/ids` | JWT | Get liked song IDs only |

### Playlists — `/api/playlists`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/` | JWT | List all playlists |
| POST | `/` | JWT | Create a playlist |
| GET | `/<id>` | JWT | Get playlist details |
| PUT | `/<id>` | JWT | Rename a playlist |
| DELETE | `/<id>` | JWT | Delete a playlist |
| POST | `/<id>/songs` | JWT | Add song to playlist |
| DELETE | `/<id>/songs/<song_id>` | JWT | Remove song from playlist |

### AI — `/api/ai`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/generate-playlist` | JWT | Generate AI playlist from prompt |

---

## Local Development

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (includes Docker Compose)
- Git

Optional (for running without Docker):
- Node.js 18+
- Python 3.12+

---

### Run with Docker Compose (Recommended)

```bash
# Clone the repository
git clone https://gitlab.com/sela-1119/students/shayca6/final-project/spotishay-app.git
cd spotishay-app

# Create a .env file with your secrets (see Environment Variables below)
cp .env.example .env   # if available, or create manually

# Start all services
docker compose up --build
```

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:5000 |
| MongoDB | localhost:27017 (internal) |

```bash
# Stop services
docker compose down

# Stop and remove the database volume (full reset)
docker compose down -v
```

---

### Run Backend Only (Without Docker)

```bash
cd backend

# Create and activate a virtual environment
python -m venv .venv

# Windows
.venv\Scripts\activate
# Linux / macOS
source .venv/bin/activate

pip install -r requirements.txt
python run.py
```

Health check: `GET http://localhost:5000/healthz`

---

### Run Frontend Only (Without Docker)

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: `http://localhost:5173`

---

## Environment Variables

Create a `.env` file in the project root (not committed to git).

| Variable | Description | Example |
|---|---|---|
| `MONGO_URI` | MongoDB connection string | `mongodb://mongo:27017/spotishay` |
| `JWT_SECRET` | Secret key for signing JWT tokens | `change-me-in-production` |
| `SPOTIFY_CLIENT_ID` | Spotify app client ID | `abc123...` |
| `SPOTIFY_CLIENT_SECRET` | Spotify app client secret | `xyz789...` |
| `GEMINI_API_KEY` | Google Gemini API key | `AIza...` |
| `VITE_API_BASE_URL` | Backend URL (frontend) | `http://localhost:5000` |

> Get Spotify credentials at [developer.spotify.com](https://developer.spotify.com/dashboard)  
> Get a Gemini key at [aistudio.google.com](https://aistudio.google.com/app/apikey)

---

## Running Tests

The backend has a pytest test suite using `mongomock` (no real database required):

```bash
cd backend

# Activate virtual environment first (see above)
pytest -q
```

Test files:
- `tests/test_auth.py` — Registration, login, profile
- `tests/test_songs.py` — Like / unlike, liked songs list
- `tests/test_playlists.py` — CRUD operations on playlists
- `tests/test_ai.py` — AI playlist generation flow

---

## CI/CD Pipelines

The project uses **3 separate Jenkins pipelines**, each triggered by a different event.  
All pipelines run on **Kubernetes-based agents** (ephemeral pods).

### 1. Feature Pipeline (`jenkinsfile.feature`)

Triggered on every push to a feature branch.

| Stage | Description |
|---|---|
| Checkout | Clone repo, compute `IMAGE_TAG = feature-<branch>-<build>` |
| Unit Tests | Run `pytest -q` in a Python 3.12 container |
| Build Docker Images | Build backend + frontend images (no push) |
| Helm Lint + Template | Validate Helm chart with `helm lint` and `helm template` |

**Notifications:** Discord webhook + email on every result.

---

### 2. Main Pipeline (`jenkinsfile.main`)

Triggered on every merge to `main`.

| Stage | Description |
|---|---|
| Checkout | Clone repo, compute `IMAGE_TAG = main-<build>` |
| Unit Tests | Run `pytest -q` |
| Build Images | Build backend + frontend Docker images |
| Push to DockerHub | Push both images as `shayca6/spotishay-backend:<tag>` |
| Update GitOps DEV | Clone `spotishay-gitops`, update `dev/values.yaml` with the new tag, push |

After the GitOps repo is updated, **ArgoCD** automatically detects the change and deploys the new version to the **DEV** environment.

**Notifications:** Discord webhook + email on every result.

---

### 3. Promote Pipeline (`jenkinsfile.promote`)

Manual pipeline for promoting a specific image tag to **QA** or **Prod**.

**Parameters:**

| Parameter | Description | Values |
|---|---|---|
| `ENV` | Target environment | `qa` or `prod` |
| `TAG` | Image tag to deploy | e.g. `main-42` |

**What it does:** Updates the corresponding `values.yaml` file in the `spotishay-gitops` repo, then ArgoCD deploys to the selected environment.

**Notifications:** Discord webhook + email on every result.

---

### CI/CD Flow Diagram

```
Feature Branch Push
        │
        ▼
┌──────────────────┐
│  Feature Pipeline │  tests + build (no push)
└──────────────────┘

Merge to main
        │
        ▼
┌──────────────────┐      ┌───────────────┐      ┌─────────────┐
│   Main Pipeline  │─────►│   DockerHub   │      │   ArgoCD    │
│  tests + build   │      │  push images  │      │  auto-sync  │
│  + push + GitOps │─────►│spotishay-gitops│────► │  to DEV     │
└──────────────────┘      └───────────────┘      └─────────────┘

Manual Promotion
        │
        ▼
┌──────────────────┐      ┌───────────────┐      ┌─────────────┐
│ Promote Pipeline │─────►│spotishay-gitops│────► │   ArgoCD    │
│  (QA or Prod)    │      │  update values│      │ sync QA/Prod│
└──────────────────┘      └───────────────┘      └─────────────┘
```

---

## Helm Chart

The Helm chart is located at `helm/spotishay/` and supports 3 environments.

### Environments

| File | Ingress Host | Namespace |
|---|---|---|
| `values-dev.yaml` | `app-dev.local` | `dev` |
| `values-qa.yaml` | `app-qa.local` | `qa` |
| `values-prod.yaml` | `app-prod.local` | `prod` |

### Secrets (Kubernetes)

The chart reads secrets from existing Kubernetes secrets (not created by Helm):

| Secret Name | Keys |
|---|---|
| `spotishay-app-secrets` | `JWT_SECRET`, `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, `GEMINI_API_KEY` |
| `mongodb-credentials` | `MONGO_URI` |

### Resource Limits

| Component | CPU Request | CPU Limit | Memory Request | Memory Limit |
|---|---|---|---|---|
| Backend | 200m | 500m | 256Mi | 512Mi |
| Frontend | 100m | 300m | 128Mi | 256Mi |

### Useful Helm Commands

```bash
# Validate chart
helm lint helm/spotishay

# Preview rendered manifests
helm template spotishay helm/spotishay -f helm/spotishay/values-dev.yaml

# Install to dev (manual)
helm upgrade --install spotishay helm/spotishay \
  -f helm/spotishay/values-dev.yaml \
  -n dev --create-namespace
```

---

## Monitoring

The backend exposes a `/metrics` endpoint compatible with Prometheus.

A `ServiceMonitor` resource (`backend-servicemonitor.yaml`) is included in the Helm chart so Prometheus Operator automatically discovers and scrapes the backend.

### Available Metrics

| Metric | Type | Description |
|---|---|---|
| `spotishay_http_requests_total` | Counter | Total HTTP requests, labeled by method/path/status |
| `spotishay_http_request_duration_seconds` | Histogram | Request latency with 13 buckets (5ms – 10s) |
| `spotishay_http_requests_in_progress` | Gauge | Currently active requests |
| `spotishay_http_exceptions_total` | Counter | Unhandled exceptions, labeled by type |
| `spotishay_app_info` | Info | App name, version, environment |

Dashboards are configured in Grafana (managed in the `spotishay-gitops` repository).

---

## Git Workflow

This project follows the SELA 1119 Git rules:

1. **No direct push to `main`**
2. Every change starts with a **GitLab Issue**
3. Create a **feature branch** from the issue (named `feat/<issue-description>` or `<issue-number>-<description>`)
4. Open a **Merge Request** targeting `main`
5. MR requires passing CI + code review before merge
6. After merge, the main pipeline automatically deploys to DEV

---

## Related Repositories

| Repository | Purpose |
|---|---|
| `spotishay-app` *(this repo)* | Application source code (backend, frontend, Helm chart, Jenkinsfiles) |
| [`spotishay-gitops`](https://gitlab.com/sela-1119/students/shayca6/final-project/spotishay-gitops) | GitOps repo — ArgoCD application manifests and environment-specific Helm values |
