# Implementation Plan: AI-Powered Todo Chatbot

**Branch**: `002-ai-todo-chatbot` | **Date**: 2026-07-30 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/002-ai-todo-chatbot/spec.md`

## Summary

Build an AI-powered chatbot that lets users manage their todo list through natural language conversation. The system adds Conversation and Message database models for persistent chat history, implements an MCP server exposing 5 task tools (add_task, list_tasks, complete_task, delete_task, update_task), creates a FastAPI chat endpoint that uses an LLM to process natural language and execute tools, and integrates a chat interface on the frontend.

## Technical Context

**Language/Version**: Python 3.12+ (backend), TypeScript/Next.js 14.2.2 (frontend)  
**Primary Dependencies**:  
- Backend: FastAPI (existing), SQLModel (existing), httpx, `mcp` (official MCP Python SDK), `groq` (Groq Python SDK)  
- Frontend: next@14.2.2, react@18 (existing), tailwindcss (existing), chat UI library (NEEDS CLARIFICATION: which chat component library to use — @microsoft/chatkit, custom, or other)  
**Storage**: Neon Serverless PostgreSQL (existing) via SQLModel  
**Testing**: pytest (existing backend tests for models and endpoints)  
**Target Platform**: Web (Linux server backend, browser frontend)
**Project Type**: Web application (frontend + backend)
**Performance Goals**: Chat response within 10 seconds per user message (SC-005), conversation history retrieval under 1 second
**Constraints**: AI service availability dependent; must degrade gracefully with cached/error response if Groq API unreachable; all operations scoped to authenticated user
**Scale/Scope**: Multi-user, each user has isolated conversations and tasks; designed for dozens to hundreds of active users

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Gates derived from Phase II Multi-User Todo Application Constitution v1.0.0:

1. **Spec-First Enforcement** — Does every code change in this plan originate
   from an approved `/specs/` document? **YES** — spec.md was created and approved before this plan.
2. **Traceability** — Are all changes traceable to a user story, API contract,
   or DB schema? **YES** — each user story maps to functional requirements mapped to database models, API contracts, and frontend components.
3. **Automated Validation** — Does the plan include automated tests, type
   checking, and contract validation in the task breakdown? **YES** — pytest for backend models and endpoints; Zod/Pydantic validation; contract validation in task breakdown.
4. **User Isolation** — Does the data model and every endpoint enforce
   `user_id` scoping? **YES** — Conversation and Message models include user_id FK; chat endpoint scopes by user_id path param; task tool operations execute in user context.
5. **API Contract Compliance** — Do all proposed endpoints match the
   documented paths/methods/payloads in `/specs/api/`? **N/A** — the chat endpoint is new; contracts will be documented in this feature's contracts/ directory.
6. **Type Safety** — Does the plan account for strict TypeScript and Pydantic
   validations? **YES** — Pydantic models for request/response validation on backend; strict TypeScript on frontend.

All gates pass. No violations to justify.

## Project Structure

### Documentation (this feature)

```text
specs/002-ai-todo-chatbot/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   ├── chat-api.md
│   └── mcp-tools.md
└── tasks.md             # Phase 2 output (NOT created by /sp.plan)
```

### Source Code (repository root)

```text
backend/
├── main.py              # Existing - add chat endpoint
├── models.py            # Existing - add Conversation, Message models
├── schemas.py           # Existing - add chat request/response schemas
├── auth.py              # Existing - reuse JWT auth dependency
├── database.py          # Existing - reuse DB engine/session
├── mcp_server.py        # NEW - MCP server with task tools
├── chat_agent.py        # NEW - LLM agent orchestration (Groq + tool execution)
└── requirements.txt     # Existing - add groq, mcp, httpx

frontend/
├── src/
│   ├── app/
│   │   └── chat/
│   │       └── page.tsx        # NEW - Chat page
│   ├── components/
│   │   └── ChatInterface.tsx   # NEW - Chat UI component
│   └── lib/
│       ├── api.ts              # Existing - add chat API call
│       └── types.ts            # Existing - add chat types
└── package.json         # Existing - add chat UI dependency
```

**Structure Decision**: Web application (frontend + backend) — matches existing project layout. Backend gets new files for MCP server and chat agent; frontend gets new chat page and component.

## Complexity Tracking

N/A — no constitution violations to justify.
