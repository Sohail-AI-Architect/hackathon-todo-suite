# MCP Tool Contracts

**Created**: 2026-07-30 | **Feature**: 002-ai-todo-chatbot

## Overview

The MCP server exposes 5 task management tools that the LLM agent calls based on user intent. Each tool operates in the context of the authenticated user — the `user_id` is provided by the chat agent, not by the LLM.

## Tool: add_task

Create a new task for the current user.

**Input Schema**:
```json
{
  "title": {"type": "string", "description": "Task title (1-200 chars)"},
  "description": {"type": "string", "description": "Optional task description (max 1000 chars)"}
}
```

**Output** (JSON string):
```json
{
  "success": true,
  "task": {"id": 1, "title": "Buy groceries", "description": null, "completed": false, "created_at": "..."},
  "message": "Task 'Buy groceries' created successfully."
}
```

**Error Output**:
```json
{
  "success": false,
  "error": "Title is required and must be 200 characters or less"
}
```

## Tool: list_tasks

List all tasks for the current user, optionally filtered by completion status.

**Input Schema**:
```json
{
  "completed": {"type": "boolean", "description": "Filter by completion status. Omit to return all tasks."}
}
```

**Output** (JSON string):
```json
{
  "success": true,
  "tasks": [
    {"id": 1, "title": "Buy groceries", "completed": false, "created_at": "..."},
    {"id": 2, "title": "Write report", "completed": true, "created_at": "..."}
  ],
  "count": 2
}
```

**Error Output**:
```json
{
  "success": false,
  "error": "Failed to retrieve tasks"
}
```

## Tool: complete_task

Mark a task as completed.

**Input Schema**:
```json
{
  "task_id": {"type": "integer", "description": "ID of the task to mark complete"}
}
```

**Output** (JSON string):
```json
{
  "success": true,
  "task": {"id": 1, "title": "Buy groceries", "completed": true, "updated_at": "..."},
  "message": "Task 'Buy groceries' marked as complete."
}
```

**Error Output**:
```json
{
  "success": false,
  "error": "Task not found or does not belong to you"
}
```

## Tool: delete_task

Delete a task permanently.

**Input Schema**:
```json
{
  "task_id": {"type": "integer", "description": "ID of the task to delete"}
}
```

**Output** (JSON string):
```json
{
  "success": true,
  "message": "Task 'Buy groceries' deleted successfully."
}
```

**Error Output**:
```json
{
  "success": false,
  "error": "Task not found or does not belong to you"
}
```

## Tool: update_task

Update a task's title, description, or completion status.

**Input Schema**:
```json
{
  "task_id": {"type": "integer", "description": "ID of the task to update"},
  "title": {"type": "string", "description": "New title (1-200 chars)"},
  "description": {"type": "string", "description": "New description (max 1000 chars). Pass empty string to clear."},
  "completed": {"type": "boolean", "description": "Set completion status"}
}
```

**Output** (JSON string):
```json
{
  "success": true,
  "task": {"id": 1, "title": "Buy groceries (updated)", "completed": false, "updated_at": "..."},
  "message": "Task updated successfully."
}
```

**Error Output**:
```json
{
  "success": false,
  "error": "Task not found or does not belong to you"
}
```

## User Isolation

Every tool receives the `user_id` from the chat agent (not from the LLM). All queries are scoped by `user_id`:

- `add_task`: Task created with the authenticated user's ID
- `list_tasks`: Filtered by the authenticated user's ID
- `complete_task`: Validates task ownership before updating
- `delete_task`: Validates task ownership before deleting
- `update_task`: Validates task ownership before updating
