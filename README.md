# Spoti-Shay (Final Project - SELA 1119)

Spoti-Shay is a Spotify-like demo application built for the **SELA 1119** DevOps final project.
The goal is to demonstrate a full DevOps workflow: Git (issues/branches/MRs), Docker, CI/CD with Jenkins, GitOps with ArgoCD, Kubernetes, Helm, monitoring with Prometheus/Grafana, and MongoDB.

> ⚠️ Educational project only. Not a commercial product.

---

## Repository Purpose

This repository (**spoti-shay-app**) contains the **application code**:
- `backend/` – Python Flask API
- `frontend/` – React (Vite) client
- Local development tooling (Dockerfiles + docker-compose)
- Unit tests (pytest)

Deployment / GitOps / Helm / ArgoCD manifests are maintained in a separate repository:
- `spoti-shay-gitops`

---

## Tech Stack

- Backend: **Python 3 + Flask**
- Frontend: **React + Vite**
- Database: **MongoDB**
- Containers: **Docker**
- Local compose: **docker-compose**
- CI: **Jenkins**
- CD (GitOps): **ArgoCD**
- Kubernetes deployment: **Helm**
- Monitoring: **Prometheus + Grafana**

---

## Project Structure

```text
spoti-shay-app/
  backend/
  frontend/
  docker-compose.yml
  .gitignore
  README.md
Prerequisites (Local)
Git

Docker Desktop (with Docker Compose)

(Optional) Node.js 18+ (for running frontend without Docker)

(Optional) Python 3.10+ (for running backend without Docker)

Environment Variables
Create a .env file (not committed) based on .env.example (if exists).

Common variables (example):

MONGO_URI=mongodb://mongo:27017/spotishay

Frontend API base URL:

VITE_API_BASE_URL=http://localhost:5000

Note: real variable names may differ in the codebase. Keep them consistent between compose and app config.

Run Locally with Docker Compose (Recommended)
From the repository root:

bash
Copy code
docker compose up --build
Services:

Frontend: http://localhost:3000

Backend: http://localhost:5000

MongoDB: localhost:27017 (internal name inside compose: mongo)

Stop:

bash
Copy code
docker compose down
Reset database (removes the mongo volume):

bash
Copy code
docker compose down -v
Run Backend Only (Without Docker)
bash
Copy code
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Linux/Mac:
# source .venv/bin/activate

pip install -r requirements.txt
python run.py
Backend health check:

GET /healthz

Run Frontend Only (Without Docker)
bash
Copy code
cd frontend
npm install
npm run dev
Testing (Backend)
bash
Copy code
cd backend
pytest -q
Git Workflow (SELA 1119 Rules)
No direct push to main

Every change starts with an Issue

Create a branch from the issue

Open a Merge Request

Merge to main only after review and checks pass

CI/CD Overview
CI (Jenkins)

Feature branch pipeline: build + tests + docker build (and later push)

Main branch pipeline: build + tests + docker build + push images

CD (GitOps)

Jenkins updates spoti-shay-gitops values to a new image tag (commit SHA)

ArgoCD detects the change and deploys automatically to the relevant environment

Status
Work in progress – built incrementally according to the SELA 1119 final-project requirements.

