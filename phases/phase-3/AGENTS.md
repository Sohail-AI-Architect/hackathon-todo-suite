# hackathon-todo-phase2 Development Guidelines

Auto-generated from all feature plans. Last updated: 2026-07-29

## Active Technologies
- Python 3.12+ + fastapi, uvicorn, sqlmodel, psycopg2-binary, (001-fastapi-backend-auth)
- Neon Serverless PostgreSQL (via SQLModel ORM) (001-fastapi-backend-auth)
- Python 3.12+ (backend), TypeScript/Next.js 14.2.2 (frontend) (002-ai-todo-chatbot)
- Neon Serverless PostgreSQL (existing) via SQLModel (002-ai-todo-chatbot)
- Groq API (LLM provider) + groq Python SDK, model `llama-3.3-70b-versatile` (002-ai-todo-chatbot)
- MCP SDK (mcp Python package) - 5 task tools in backend/mcp_server.py (002-ai-todo-chatbot)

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
- 002-ai-todo-chatbot: Full AI Task Assistant - rich task fields (category, priority, due_date, recurrence, tags), step-by-step guided task creation, auto-description, Urdu support, chat history sidebar, conversation endpoints
- 002-ai-todo-chatbot: Added Python 3.12+ (backend), TypeScript/Next.js 14.2.2 (frontend)
- 001-fastapi-backend-auth: Added Python 3.12+ + fastapi, uvicorn, sqlmodel, psycopg2-binary,

- 001-frontend-auth-ui: Added TypeScript (Next.js 14.2.2, React 18) + next@14.2.2, react@18, better-auth, tailwindcss,

<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->
