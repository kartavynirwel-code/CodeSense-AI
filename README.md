# CodeSense AI

> AI-Powered GitHub PR Code Review Platform

CodeSense AI automatically analyzes GitHub Pull Requests using GPT-4 and surfaces security vulnerabilities, code quality issues, and best-practice violations — directly in your dashboard.

## Tech Stack

| Layer       | Technology                              |
|-------------|-----------------------------------------|
| Backend     | Spring Boot 3.2, Java 21, Spring AI     |
| AI          | OpenAI GPT-4 via Spring AI ChatClient   |
| Auth        | JWT (HS256), Spring Security            |
| Database    | MySQL 8.0, Spring Data JPA              |
| Frontend    | React 18, Vite, Tailwind CSS            |
| Container   | Docker, Docker Compose                  |
| K8s         | EKS, nginx Ingress, cert-manager        |
| CI/CD       | Jenkins → ECR → ArgoCD (GitOps)         |
| Monitoring  | Prometheus + Grafana                    |

## Quick Start (Docker Compose)

```bash
# 1. Create .env file
cat > .env <<EOF
DB_USERNAME=codesense
DB_PASSWORD=yourpassword
JWT_SECRET=your_min_32_char_secret_key_here
OPENAI_API_KEY=sk-...
GITHUB_TOKEN=ghp_...
EOF

# 2. Start all services
docker compose up -d

# 3. Access the app
open http://localhost:3000
```

## Project Structure

```
codesense-ai/
├── backend/          Spring Boot API
├── frontend/         React SPA
├── k8s/              Kubernetes manifests
│   ├── namespace.yaml
│   ├── configmap.yaml
│   ├── secret.yaml
│   ├── backend-deployment.yaml
│   ├── frontend-deployment.yaml
│   ├── mysql-statefulset.yaml
│   ├── ingress.yaml
│   └── monitoring.yaml
├── argocd/           GitOps config
│   └── application.yaml
└── Jenkinsfile       Jenkins CI/CD pipeline
```

## Required Jenkins Credentials

Add these in **Manage Jenkins → Credentials → Global** as *Secret text*:

| Credential ID           | Description                       |
|-------------------------|-----------------------------------|
| `AWS_ACCESS_KEY_ID`     | AWS IAM key with ECR/EKS access   |
| `AWS_SECRET_ACCESS_KEY` | AWS IAM secret                    |
| `AWS_ACCOUNT_ID`        | Your 12-digit AWS account ID      |
| `GH_PAT`                | GitHub PAT for manifest commits   |

### Required Jenkins Plugins

- **Pipeline** (Declarative Pipeline support)
- **Git** (SCM checkout)
- **Docker Pipeline** (Docker build/push steps)
- **NodeJS** (configure a `NodeJS-20` tool installation)
- **Credentials Binding** (inject secrets into steps)
- **AWS Steps** (optional, for ECR auth via `withAWS`)

## API Endpoints

| Method | Path                          | Auth | Description              |
|--------|-------------------------------|------|--------------------------|
| POST   | `/api/auth/register`          | No   | Register a new user      |
| POST   | `/api/auth/login`             | No   | Login, returns JWT       |
| GET    | `/api/auth/profile`           | Yes  | Get current user         |
| POST   | `/api/reviews`                | Yes  | Submit PR for review     |
| GET    | `/api/reviews`                | Yes  | List my reviews          |
| GET    | `/api/reviews/{id}`           | Yes  | Get review details       |
| GET    | `/api/notifications`          | Yes  | Get unread notifications |
| PUT    | `/api/notifications/{id}/read`| Yes  | Mark notification read   |
| GET    | `/actuator/health`            | No   | Health check             |
| GET    | `/actuator/prometheus`        | No   | Prometheus metrics       |
