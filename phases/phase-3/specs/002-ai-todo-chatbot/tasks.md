---
description: "Task list for AI-Powered Todo Chatbot feature implementation"
---

# Tasks: AI-Powered Todo Chatbot

**Input**: Design documents from /specs/002-ai-todo-chatbot/
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Not requested in spec - no test tasks included.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: [ID] [P?] [Story] Description

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Web app**: ackend/, rontend/ at repository root

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Install new dependencies and configure environment

- [X] T001 Install backend Python dependencies (groq, mcp, httpx) in backend/requirements.txt
- [X] T002 Add GROQ_API_KEY to backend/.env.example

**Checkpoint**: Backend dependencies ready for new code

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Database models, schemas, types, and MCP tools that all user stories depend on

**CRITICAL**: No user story work can begin until this phase is complete

- [X] T003 [P] Add Conversation model to backend/models.py per data-model.md
- [X] T004 [P] Add Message model to backend/models.py per data-model.md
- [X] T005 Add chat request/response schemas (ChatRequest, ChatResponse) to backend/schemas.py per contracts/chat-api.md
- [X] T006 [P] Add chat-related TypeScript types to frontend/src/lib/types.ts
- [X] T007 Implement MCP server with all 5 task tools (add_task, list_tasks, complete_task, delete_task, update_task) in backend/mcp_server.py per contracts/mcp-tools.md

### Cross-Cutting Constitution Tasks

- [X] T008 [P] User Isolation: Verify Conversation and Message models scope queries by user_id in backend/models.py
- [X] T009 [P] Type Safety: Define Pydantic validation models for all chat request/response schemas in backend/schemas.py
- [ ] T010 Run SQLModel create_all or alembic migration to create conversations and messages tables

**Checkpoint**: Foundation ready - user story implementation can now begin

---

## Phase 3: User Story 1 - Add a task via natural language chat (Priority: P1) MVP

**Goal**: A user can send a chat message like "Add a task to buy groceries" and the AI creates the task and confirms it.

**Independent Test**: Send a POST request to /api/{user_id}/chat with {"message": "Add a task to buy groceries"} and verify the response includes a confirmation and the task appears in the user's task list.

### Implementation for User Story 1

- [X] T011 [US1] Implement chat agent with LLM orchestration, system prompt, and tool execution loop in backend/chat_agent.py using Groq SDK + MCP tools
- [X] T012 [US1] Implement POST /api/{user_id}/chat endpoint with JWT auth, user_id validation, conversation management, and error handling in backend/main.py per contracts/chat-api.md
- [X] T013 [P] [US1] Create ChatInterface React component with message list, input field, and auto-scroll in frontend/src/components/ChatInterface.tsx using Tailwind CSS
- [X] T014 [US1] Create chat page route in frontend/src/app/chat/page.tsx that renders ChatInterface and handles auth
- [X] T015 [US1] Add sendChatMessage API function to frontend/src/lib/api.ts for POST /api/{user_id}/chat

**Checkpoint**: User can type "Add a task to buy groceries" in the chat UI and see the task created in their task list. MVP is demonstrable!

---

## Phase 4: User Story 2 - List and query tasks via chat (Priority: P1)

**Goal**: A user can ask "What are my tasks?" or "Show incomplete tasks" and the AI returns their task list.

**Independent Test**: Create 3 tasks, then send "What are my tasks?" via chat and verify the AI lists all 3 correctly. Then send "Show only incomplete tasks" and verify only incomplete ones appear.

### Implementation for User Story 2

- [X] T016 [P] [US2] Add list_tasks tool call handling to chat agent system prompt and tool configuration in backend/chat_agent.py
- [ ] T017 [US2] Test end-to-end listing flow: user message triggers list_tasks call, AI formats and returns task list in chat

**Checkpoint**: User can query their tasks via natural language and see formatted results in the chat

---

## Phase 5: User Story 3 - Complete, update, and delete tasks via chat (Priority: P2)

**Goal**: A user can manage existing tasks by saying "Mark Buy groceries as done", "Change report title to Final Report", or "Delete the old task".

**Independent Test**: Create a task, then send "Mark 'Buy groceries' as complete" and verify the task's completed status changes. Then send "Delete 'Buy groceries'" and verify it is removed.

### Implementation for User Story 3

- [X] T018 [P] [US3] Add complete_task, delete_task, update_task tool call handling to chat agent tool configuration in backend/chat_agent.py
- [ ] T019 [US3] Test end-to-end complete/update/delete flows with user isolation (verify User A cannot modify User B's tasks)

**Checkpoint**: User can fully manage their task lifecycle through natural language chat

---

## Phase 6: User Story 4 - Continue a previous conversation (Priority: P2)

**Goal**: A user returns to the chatbot and the system recalls prior conversation context so they can pick up where they left off.

**Independent Test**: Start a conversation, send several messages, then continue the same conversation (using the conversation_id) and verify the AI references earlier context.

### Implementation for User Story 4

- [X] T020 [P] [US4] Load conversation history from DB and include in LLM context in backend/chat_agent.py
- [X] T021 [P] [US4] Implement conversation_id passthrough in frontend chat UI (store conversation_id from response, send with next request) in frontend/src/components/ChatInterface.tsx
- [X] T022 [US4] Handle conversation not found / wrong user edge cases with 404 error in backend/main.py

**Checkpoint**: User can close the browser, reopen, and continue the same conversation with full history

---

## Phase 7: User Story 5 - AI handles ambiguous or unsupported requests (Priority: P3)

**Goal**: When a user sends an unclear message or one outside task management scope, the AI responds helpfully rather than failing.

**Independent Test**: Send "What is the weather?" and verify the AI explains it can only help with task management. Send an empty message and verify a validation error.

### Implementation for User Story 5

- [X] T023 [US5] Add ambiguous/unscoped request handling instructions to chat agent system prompt in backend/chat_agent.py
- [X] T024 [US5] Implement input validation for empty messages and length limits in backend/schemas.py
- [X] T025 [US5] Handle Groq API unavailability gracefully with 503 error and message preservation in backend/chat_agent.py

**Checkpoint**: Chatbot handles edge cases gracefully without crashing or producing incorrect actions

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [X] T026 [P] Add API error handling and status display in frontend chat UI in frontend/src/components/ChatInterface.tsx
- [X] T027 [P] Verify conversation isolation: User A cannot access User B's conversations via chat endpoint in backend/main.py
- [X] T028 [P] Update backend AGENTS.md with new technologies if needed
- [X] T029 Verify all contracts match implementation - cross-check chat-api.md and mcp-tools.md against code

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-7)**: All depend on Foundational phase completion
- **Polish (Phase 8)**: Depends on all desired user stories being complete

### User Story Dependencies

- **US1 (P1)**: Can start after Foundational - No dependencies on other stories
- **US2 (P1)**: Depends on US1 (shares chat agent base) but is independently testable once chat agent exists
- **US3 (P2)**: Depends on US1 (shares chat agent base) - independently testable
- **US4 (P2)**: Depends on US1 (chat endpoint must exist) - adds conversation history
- **US5 (P3)**: Depends on US1 (chat agent must exist) - adds error handling hardening

### Within Each User Story

- Core implementation before integration
- Story complete before moving to next priority
- Earlier stories (US1, US2) deliver value first

### Parallel Opportunities

- T003 and T004 (models) can run in parallel
- T006 (frontend types) and T005 (backend schemas) can run in parallel
- T013 (frontend component) can run in parallel with T011-T012 (backend work)
- Once core infrastructure is done, US2-US5 tool additions are small parallel tasks

---

## Parallel Example: User Story 1

`ash
# Launch backend and frontend tasks together:
Task: T011 Implement chat agent in backend/chat_agent.py
Task: T012 Implement chat endpoint in backend/main.py
Task: T013 Create ChatInterface component in frontend/src/components/ChatInterface.tsx
`

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: User Story 1
4. STOP and VALIDATE: Test User Story 1 independently (add a task via chat)
5. Deploy/demo if ready

### Incremental Delivery

1. Setup + Foundational: Foundation ready
2. Add US1: MVP - user can add tasks via chat
3. Add US2: User can list/query tasks via chat
4. Add US3: User can complete/update/delete tasks via chat
5. Add US4: Conversation continuity
6. Add US5: Graceful error handling

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- MCP tools in mcp_server.py use SQLModel sessions scoped to authenticated user
- Groq API key must be set before chat_agent.py can function
