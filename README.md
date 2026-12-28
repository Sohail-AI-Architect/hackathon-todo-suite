# Hackathon Todo Suite

[![CI](https://github.com/Sohail-AI-Architect/hackathon-todo-suite/actions/workflows/ci.yml/badge.svg)](https://github.com/Sohail-AI-Architect/hackathon-todo-suite/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**One todo product, built five ways.** This monorepo collects all five phases of
the hackathon todo project into a single, tested, CI-verified codebase. Each
phase is a self-contained step in an evolution from a Python console app to an
event-driven, AI-powered platform on Kubernetes.

## What to try

Compare the phase folders to see where persistence, authentication, conversational tools and deployment infrastructure enter the design.

[Inspect CI runs](https://github.com/Sohail-AI-Architect/hackathon-todo-suite/actions)

## The journey

```mermaid
flowchart LR
    P1["1 · Console CLI<br/>Python · in-memory"] --> P2["2 · Full-stack web<br/>FastAPI · Next.js · Neon · JWT"]
    P2 --> P3["3 · AI + MCP<br/>Groq tool calling · conversations"]
    P3 --> P4["4 · Cloud-native<br/>Docker · Helm · Kubernetes"]
    P4 --> P5["5 · Event-driven<br/>Dapr pub/sub · workers · WebSockets"]
```

| Phase | What it adds | Stack | Tests |
| --- | --- | --- | --- |
| [1 — Console app](phases/phase-1/) | In-memory menu-driven todo CLI | Python 3.13+, uv, pytest, ruff | 25 pytest |
| [2 — Full-stack web](phases/phase-2/) | Multi-user task app with JWT auth | FastAPI, SQLModel, Neon, Next.js 16.5.3, Tailwind | 3 Vitest, 3 pytest |
| [3 — AI chatbot](phases/phase-3/) | Groq agent that calls 5 MCP task tools via `/api/{user_id}/chat`; `/chat` UI | FastAPI, Groq, MCP SDK, Next.js | 3 Vitest, auth + tool tests |
| [4 — Kubernetes](phases/phase-4/) | Containers, Helm chart, probes, HPA, ingress | Docker, Helm 3, Minikube | Frontend + Helm checks |
| [5 — Event-driven](phases/phase-5/) | Dapr pub/sub, audit/notification/recurring workers, WebSocket sync | Dapr, Redis, Neon, FastAPI, Next.js | Frontend, backend, workers, ws-sync |

Every phase keeps its own source, specs (`specs/`), prompt history (`history/`)
and documentation, so it can be read, run and understood on its own.

## Repository layout

```text
.
├── .github/workflows/ci.yml     # hygiene, PowerShell syntax, tests and builds
├── scripts/
│   ├── ci_hygiene.py            # secret, encoding and artefact guard
│   └── check-powershell.ps1     # syntax-checks every .ps1 without executing it
├── phases/
│   ├── phase-1/                 # Python console app
│   ├── phase-2/                 # FastAPI backend + Next.js frontend
│   ├── phase-3/                 # + AI chat, MCP tools, conversations
│   ├── phase-4/                 # + Dockerfiles, Helm chart, Kubernetes docs
│   └── phase-5/                 # + Dapr services, workers, ws-sync
├── LICENSE
└── README.md
```

## Quick start

### Phase 1 — Python console app

```bash
cd phases/phase-1
uv sync
uv run todo-app
uv run pytest -q
```

### Phases 2–5 — frontend

```bash
cd phases/phase-N/frontend        # N = 2, 3, 4 or 5
npm ci
npm run typecheck
npm run lint
npm test
npm run build
npm run dev                       # http://localhost:3000
```

### Phases 2–5 — backend

```bash
cd phases/phase-N/backend         # N = 2, 3, 4 or 5
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env              # set NEON_DB_URL, BETTER_AUTH_SECRET, and GROQ_API_KEY (3–5)
uvicorn main:app --reload --port 8000
```

`tests/test_mcp_tools.py` (phases 3–5) creates tables and writes rows, so run it
only against a disposable Neon branch. The auth, event, worker and ws-sync tests
need no live database.

### Phase 3 — AI chat and MCP tools

Phase 3 adds the Groq-powered assistant and the MCP tool layer on top of the
Phase 2 stack:

- **Set `GROQ_API_KEY` for the assistant.** In `phases/phase-3/backend/.env`,
  set `GROQ_API_KEY` to a key from
  [console.groq.com/keys](https://console.groq.com/keys). The chat agent uses
  `llama-3.1-8b-instant`. Without the key, the chat endpoint responds with an
  "AI service is not configured" message instead of creating tasks.
- **AI chat endpoint:** `POST /api/{user_id}/chat` with
  `Authorization: Bearer <token>` and a JSON body such as
  `{"message": "Add a task to buy groceries"}`. Pass `"conversation_id"` to
  continue an existing conversation; the response returns `reply` and
  `conversation_id`. The chat page is at http://localhost:3000/chat.
- **MCP server and tools:** `phases/phase-3/backend/mcp_server.py` defines the
  five MCP tools in `MCP_TOOLS` — `add_task`, `list_tasks`, `complete_task`,
  `update_task` and `delete_task` — each with a JSON input schema and per-user
  scoping (the user comes from the JWT, never from the model). `chat_agent.py`
  dispatches every tool call through this layer, so the LLM never touches the
  database directly. Tool contracts:
  [`phases/phase-3/specs/002-ai-todo-chatbot/contracts/mcp-tools.md`](phases/phase-3/specs/002-ai-todo-chatbot/contracts/mcp-tools.md).

### Phase 4–5 — Kubernetes

```bash
minikube start --driver=docker
minikube addons enable metrics-server ingress
# Follow the phase guide for image builds and Helm install:
#   phases/phase-4/docs/LOCAL_DEPLOYMENT.md
#   phases/phase-5/docs/EVENT_DRIVEN.md
```

## Configuration and secrets

- Backends read `NEON_DB_URL`, `BETTER_AUTH_SECRET`, `GROQ_API_KEY` (and
  `CORS_ORIGINS`, `DAPR_HTTP_PORT` where relevant) from the environment.
- Helm charts contain **no credentials**. Provide real values at install time
  through an untracked, gitignored `helm/todo-app/values-local.yaml` or `--set`.
- `.env.example` files contain clearly labelled placeholders only.
- `scripts/ci_hygiene.py` fails CI if a credential-shaped value, `.env` file,
  build artefact, UTF-8 BOM, CRLF line ending or nested `.git` directory is
  committed.

## Continuous integration

`.github/workflows/ci.yml` runs on every push and pull request:

1. **Repository hygiene** — `python scripts/ci_hygiene.py` plus a PowerShell
   AST syntax check of every `.ps1` file.
2. **Phase 1** — `uv sync`, `ruff check .`, `pytest`.
3. **Frontend matrix (phases 2–5, `fail-fast: false`)** — `npm ci`, typecheck,
   lint, tests and production build.
4. **Backend matrix (phases 2–5, `fail-fast: false`)** — database-free pytest
   suites with placeholder environment values.
5. **Phase 5 services** — workers and `ws-sync` test suites.

All lockfiles (`uv.lock`, `package-lock.json`) are committed and used in CI.

## License

[MIT](LICENSE) © 2026 Sohail-AI-Architect
