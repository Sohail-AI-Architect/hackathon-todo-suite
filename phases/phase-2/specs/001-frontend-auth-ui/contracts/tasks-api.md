# Tasks API Contracts

Base URL: `http://localhost:8000/api/tasks`

All endpoints require `Authorization: Bearer <token>` header.

## GET /api/tasks

List all tasks for the authenticated user.

**Query Parameters:**
- `is_completed` (optional boolean) — filter by completion status

**Success Response (200):**
```json
{
  "data": [
    {
      "id": "uuid-string",
      "title": "Buy groceries",
      "description": "Milk, eggs, bread",
      "is_completed": false,
      "created_at": "2026-07-29T12:00:00Z",
      "updated_at": "2026-07-29T12:00:00Z"
    }
  ]
}
```

## POST /api/tasks

Create a new task.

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
  "data": {
    "id": "uuid-string",
    "title": "Buy groceries",
    "description": "Milk, eggs, bread",
    "is_completed": false,
    "created_at": "2026-07-29T12:00:00Z",
    "updated_at": "2026-07-29T12:00:00Z"
  }
}
```

**Error Responses:**
- `400` — Validation error (missing title, title empty)
- `401` — Missing or invalid token

## PUT /api/tasks/{task_id}

Update an existing task.

**Request Body (all fields optional):**
```json
{
  "title": "Updated title",
  "description": "Updated description",
  "is_completed": true
}
```

**Success Response (200):**
```json
{
  "data": {
    "id": "uuid-string",
    "title": "Updated title",
    "description": "Updated description",
    "is_completed": true,
    "created_at": "2026-07-29T12:00:00Z",
    "updated_at": "2026-07-29T12:01:00Z"
  }
}
```

**Error Responses:**
- `400` — Validation error
- `401` — Missing or invalid token
- `403` — Task does not belong to user
- `404` — Task not found

## DELETE /api/tasks/{task_id}

Delete a task.

**Success Response (200):**
```json
{
  "message": "Task deleted successfully"
}
```

**Error Responses:**
- `401` — Missing or invalid token
- `403` — Task does not belong to user
- `404` — Task not found
