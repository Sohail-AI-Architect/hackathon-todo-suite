# hackathon-todo-phase2 Development Guidelines

Auto-generated from all feature plans. Last updated: 2026-08-01

## Active Technologies
- Python 3.12+ + fastapi, uvicorn, sqlmodel, psycopg2-binary, (001-fastapi-backend-auth)
- Neon Serverless PostgreSQL (via SQLModel ORM) (001-fastapi-backend-auth)
- Python 3.12+ (backend), TypeScript/Next.js 14.2.2 (frontend) (002-ai-todo-chatbot)
- Neon Serverless PostgreSQL (existing) via SQLModel (002-ai-todo-chatbot)
- Groq API (LLM provider) + groq Python SDK, model `llama-3.3-70b-versatile` (002-ai-todo-chatbot)
- MCP SDK (mcp Python package) - 5 task tools in backend/mcp_server.py (002-ai-todo-chatbot)
- Python 3.11 (backend container, `python:3.11-slim`); Node.js 18 (frontend container, `node:18-alpine`); Kubernetes 1.28+ via Minikube; Helm v3; kubectl; Docker 24+ (003-kubernetes-deployment)
- Neon Serverless PostgreSQL (existing, external) via SQLModel — connection string injected through a Kubernetes Secret; SQLite file-based fallback documented for environments without an external database (decision in research.md) (003-kubernetes-deployment)

- TypeScript (Next.js 14.2.2, React 18) + next@14.2.2, react@18, better-auth, tailwindcss, (001-frontend-auth-ui)

## Project Structure

```text
backend/
frontend/
tests/
```

## Commands

npm test; npm run lint

# Start backend
cd backend; uvicorn main:app --reload --port 8000

## Code Style

TypeScript (Next.js 14.2.2, React 18): Follow standard conventions

## Recent Changes
- 003-kubernetes-deployment: Added Python 3.11 (backend container, `python:3.11-slim`); Node.js 18 (frontend container, `node:18-alpine`); Kubernetes 1.28+ via Minikube; Helm v3; kubectl; Docker 24+
- 002-ai-todo-chatbot: Full AI Task Assistant - rich task fields (category, priority, due_date, recurrence, tags), step-by-step guided task creation, auto-description, Urdu support, chat history sidebar, conversation endpoints
- 002-ai-todo-chatbot: Added Python 3.12+ (backend), TypeScript/Next.js 14.2.2 (frontend)


<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->
