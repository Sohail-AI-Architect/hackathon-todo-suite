# Phase 3 — AI Chatbot with MCP Tool Calling

Adds a conversational assistant that can create, list, complete, update and
delete tasks through tools. The LLM never touches the database directly: every
action goes through a small, typed tool layer that is also exposed as an MCP
server.

## Features

- Groq-powered chat agent (`llama-3.1-8b-instant`) with tool calling, retry on
  transient `tool_use_failed` responses, and graceful fallback messaging.
- Five task tools — `add_task`, `list_tasks`, `complete_task`, `update_task`,
  `delete_task` — with argument validation and per-user isolation.
- Conversations and messages persisted per user in PostgreSQL; users can
  resume or delete chats and see history in the `/chat` page.
- Quick-action chips (add task, all tasks, completed, incomplete, auto-describe)
  in the chat UI.
- Backend tests for auth and tool behaviour, plus frontend chat component tests.

## Stack

| Layer | Choice |
| --- | --- |
| Backend | FastAPI, SQLModel, Neon PostgreSQL |
| AI | Groq SDK (`llama-3.1-8b-instant`), MCP Python SDK |
| Frontend | Next.js 14.2.35 (App Router), React 18, TypeScript, Tailwind CSS |
| Tests | pytest, Vitest + Testing Library |

## Quick start

```bash
# Backend
cd phases/phase-3/backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                # set NEON_DB_URL, BETTER_AUTH_SECRET, GROQ_API_KEY
uvicorn main:app --reload --port 8000

# Frontend (new terminal)
cd phases/phase-3/frontend
npm ci
npm run dev                                         # http://localhost:3000
```

Environment variables for the frontend (`frontend/.env.local`, untracked):
`NEON_DB_URL`, `BETTER_AUTH_SECRET`, `NEXT_PUBLIC_API_URL`.

## Tests and checks

```bash
# Frontend
cd phases/phase-3/frontend
npm run typecheck && npm run lint && npm test && npm run build

# Backend: auth and MCP tool tests
cd phases/phase-3/backend
python -m pytest tests/test_mcp_tools.py -q   # needs a disposable database; see note below
python -m pytest tests/test_auth.py -q        # no database needed
```

> `tests/test_mcp_tools.py` creates tables, runs migrations and inserts/deletes
> rows. Run it only against a disposable Neon branch, never production.

## Key backend files

| File | Purpose |
| --- | --- |
| `main.py` | Task, conversation and chat endpoints |
| `chat_agent.py` | Groq client, system prompt and tool-call loop |
| `mcp_server.py` | Tool definitions shared by chat and MCP |
| `models.py` | `User`, `Task`, `Conversation`, `Message` |
| `auth.py` | JWT-based user resolution |

## Learn more

- Chatbot spec: [`specs/002-ai-todo-chatbot/`](specs/002-ai-todo-chatbot/)
- Previous step: [`../phase-2/`](../phase-2/) · Next step: [`../phase-4/`](../phase-4/)
