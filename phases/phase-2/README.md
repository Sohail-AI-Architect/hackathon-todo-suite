# Phase 2 — Full-Stack Web App with Authentication

Turns the console app into a multi-user product: a FastAPI + Neon PostgreSQL
backend, a Next.js App Router frontend, and JWT authentication.

## Features

- Email/password sign-up and sign-in through Next.js API routes, with bcrypt
  password hashing and JWT issuance.
- FastAPI verifies the same JWT with a shared `BETTER_AUTH_SECRET` and protects
  every task route.
- Per-user task CRUD with completion toggling, categories, priorities and due
  dates, persisted in Neon PostgreSQL via SQLModel.
- Responsive dashboard with light/dark themes and English/Urdu UI strings.
- 3 frontend tests (Vitest + Testing Library) and backend auth tests (pytest).

## Stack

| Layer | Choice |
| --- | --- |
| Backend | FastAPI, SQLModel, SQLAlchemy 2.1, Neon PostgreSQL (`psycopg` / `psycopg2`) |
| Frontend | Next.js 14.2.35 (App Router), React 18, TypeScript, Tailwind CSS |
| Auth | bcryptjs + jsonwebtoken (Next.js routes), PyJWT (FastAPI) |
| Frontend tests | Vitest, Testing Library, jsdom |
| Backend tests | pytest, httpx |

## Quick start

### Backend

```bash
cd phases/phase-2/backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                # then fill in real values
uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd phases/phase-2/frontend
npm ci
npm run dev        # http://localhost:3000
```

Create `frontend/.env.local` (untracked):

```dotenv
NEON_DB_URL=postgresql://user:password@host:5432/todoapp?sslmode=require
BETTER_AUTH_SECRET=<same long random string as the backend>
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## Tests and checks

```bash
# Frontend (typecheck, lint, tests, production build)
cd phases/phase-2/frontend
npm run typecheck && npm run lint && npm test && npm run build

# Backend (tests that do not need a live database)
cd phases/phase-2/backend
python -m pytest tests -q
```

> `tests/test_mcp_tools.py` in later phases requires a live PostgreSQL database
> and writes rows. Point it at a disposable Neon branch only, never production.

## Project layout

```text
phases/phase-2/
├── backend/
│   ├── main.py            # FastAPI task routes
│   ├── auth.py            # JWT verification dependency
│   ├── database.py        # SQLModel engine and session
│   ├── models.py          # User and Task tables
│   ├── schemas.py         # Pydantic request/response models
│   ├── requirements.txt
│   ├── .env.example
│   └── tests/test_auth.py
├── frontend/
│   ├── src/app/           # pages, dashboard, auth API routes
│   ├── src/components/    # TaskCard, TaskForm, TaskList, AuthForm, ...
│   ├── src/lib/           # api client, db pool, translations, types
│   └── src/components/TaskForm.test.tsx
└── specs/                 # backend auth and frontend auth UI specifications
```

## Learn more

- Auth backend spec: [`specs/001-fastapi-backend-auth/`](specs/001-fastapi-backend-auth/)
- Auth UI spec: [`specs/001-frontend-auth-ui/`](specs/001-frontend-auth-ui/)
- Previous step: [`../phase-1/`](../phase-1/) · Next step: [`../phase-3/`](../phase-3/)
