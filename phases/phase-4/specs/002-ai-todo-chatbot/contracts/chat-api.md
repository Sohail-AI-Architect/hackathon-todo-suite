# API Contract: Chat Endpoint

**Created**: 2026-07-30 | **Feature**: 002-ai-todo-chatbot

## POST /api/{user_id}/chat

Send a message to the AI chatbot and receive a response. The endpoint manages conversation lifecycle — creates new conversations or continues existing ones.

### Authentication

Requires Bearer JWT token (Authorization header). The `user_id` path parameter MUST match the authenticated user's ID from the token.

### Request

**Headers**:
```
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

**Path Parameters**:
| Parameter | Type | Description |
|-----------|------|-------------|
| user_id | string | Authenticated user's ID (must match JWT sub claim) |

**Body** (application/json):
```json
{
  "message": "Add a task to buy groceries",
  "conversation_id": null
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| message | string | Yes | The user's natural language message. Min 1 char, max 10000 chars. |
| conversation_id | int | No | ID of existing conversation to continue. If null/omitted, a new conversation is created. |

### Response

**201 Created** — Successful chat response:
```json
{
  "reply": "I've added 'Buy groceries' to your task list!",
  "conversation_id": 5
}
```

| Field | Type | Description |
|-------|------|-------------|
| reply | string | The AI's natural language response message |
| conversation_id | int | The conversation ID (new or existing) for continuing the chat |

**400 Bad Request** — Validation error:
```json
{
  "detail": "message must not be empty"
}
```

**401 Unauthorized** — Missing or invalid JWT:
```json
{
  "detail": "Not authenticated"
}
```

**403 Forbidden** — user_id mismatch:
```json
{
  "detail": "User ID mismatch"
}
```

**503 Service Unavailable** — AI service unreachable:
```json
{
  "detail": "AI service is temporarily unavailable. Please try again later."
}
```

### Error Codes

| Status | Condition |
|--------|-----------|
| 400 | Empty message, message too long, invalid conversation_id |
| 401 | Missing or expired JWT |
| 403 | user_id path param doesn't match authenticated user |
| 404 | conversation_id references a conversation that doesn't belong to this user |
| 503 | Groq API unreachable or returns errors |

### Sequence

```
Client                    FastAPI Backend                DB              Groq API
  │                            │                         │                  │
  │── POST /api/{user_id}/chat ──→                      │                  │
  │                            │                         │                  │
  │                            │── verify JWT ──────────→│                  │
  │                            │← token valid ───────────│                  │
  │                            │                         │                  │
  │                            │── lookup/create ───────→│                  │
  │                            │   conversation          │                  │
  │                            │← conversation ──────────│                  │
  │                            │                         │                  │
  │                            │── save user msg ───────→│                  │
  │                            │                         │                  │
  │                            │── load history ────────→│                  │
  │                            │← messages ──────────────│                  │
  │                            │                         │                  │
  │                            │── POST chat.completions ──────────────────→│
  │                            │   (history + tools)     │                  │
  │                            │← response ────────────────────────────────│
  │                            │                         │                  │
  │                            │── if tool call ────────→│                  │
  │                            │   execute MCP tool      │                  │
  │                            │← result ─────────────────│                  │
  │                            │                         │                  │
  │                            │── POST chat.completions ──────────────────→│
  │                            │   (tool result)         │                  │
  │                            │← final response ───────────────────────────│
  │                            │                         │                  │
  │                            │── save assistant msg ──→│                  │
  │                            │                         │                  │
  │← 201 {reply, conversation_id}                        │                  │
```
