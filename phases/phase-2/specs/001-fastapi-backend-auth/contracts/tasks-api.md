# Tasks API Contracts

Base URL: `http://localhost:8000/api`

All endpoints require `Authorization: Bearer <token>` header.

## GET /api/tasks

List all tasks for the authenticated user.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `completed` (optional boolean) — filter by completion status

**Success Response (200):**
```json
{
  "tasks": [
    {
      "id": 1,
      "user_id": "uuid-string",
      "title": "Buy groceries",
      "description": "Milk, eggs, bread",
      "completed": false,
      "created_at": "2026-07-29T12:00:00Z",
      "updated_at": "2026-07-29T12:00:00Z"
    }
  ]
}
```

**Error Responses:**
- `401` — Missing or invalid token

## POST /api/tasks

Create a new task.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "title": "Buy groceries",
  "description": "Milk, eggs, bread"
}
```

**Success Response (201):**
```json
{
  "id": 1,
  "user_id": "uuid-string",
  "title": "Buy groceries",
  "description": "Milk, eggs, bread",
  "completed": false,
  "created_at": "2026-07-29T12:00:00Z",
  "updated_at": "2026-07-29T12:00:00Z"
}
```

**Error Responses:**
- `401` — Missing or invalid token
- `422` — Validation error (missing title, title >200 chars, description >1000 chars)

## GET /api/tasks/{task_id}

Get a specific task.

**Headers:** `Authorization: Bearer <token>`

**Success Response (200):**
```json
{
  "id": 1,
  "user_id": "uuid-string",
  "title": "Buy groceries",
  "description": "Milk, eggs, bread",
  "completed": false,
  "created_at": "2026-07-29T12:00:00Z",
  "updated_at": "2026-07-29T12:00:00Z"
}
```

**Error Responses:**
- `401` — Missing or invalid token
- `404` — Task not found or not owned by user

## PUT /api/tasks/{task_id}

Update a task (partial or full update).

**Headers:** `Authorization: Bearer <token>`

**Request Body (all fields optional):**
```json
{
  "title": "Updated title",
  "description": "Updated description",
  "completed": true
}
```

**Success Response (200):**
```json
{
  "id": 1,
  "user_id": "uuid-string",
  "title": "Updated title",
  "description": "Updated description",
  "completed": true,
  "created_at": "2026-07-29T12:00:00Z",
  "updated_at": "2026-07-29T12:01:00Z"
}
```

**Error Responses:**
- `401` — Missing or invalid token
- `404` — Task not found or not owned by user
- `422` — Validation error

## DELETE /api/tasks/{task_id}

Delete a task.

**Headers:** `Authorization: Bearer <token>`

**Success Response (200):**
```json
{
  "message": "Task deleted successfully"
}
```

**Error Responses:**
- `401` — Missing or invalid token
- `404` — Task not found or not owned by user

## PATCH /api/tasks/{task_id}/complete

Toggle task completion status.

**Headers:** `Authorization: Bearer <token>`

**Success Response (200):**
```json
{
  "id": 1,
  "user_id": "uuid-string",
  "title": "Buy groceries",
  "description": "Milk, eggs, bread",
  "completed": true,
  "created_at": "2026-07-29T12:00:00Z",
  "updated_at": "2026-07-29T12:01:00Z"
}
```

**Error Responses:**
- `401` — Missing or invalid token
- `404` — Task not found or not owned by user
