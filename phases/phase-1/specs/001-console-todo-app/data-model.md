# Data Model: Console Todo App (Phase I)

## Entity: Task

| Field | Type | Constraints | Default | Description |
|-------|------|-------------|---------|-------------|
| `id` | `int` | Auto-incremented, read-only after creation | `None` (assigned by manager) | Unique numeric identifier |
| `title` | `str` | 1-200 chars, not empty/whitespace | (required) | Short task description |
| `description` | `Optional[str]` | Max 1000 chars | `None` | Optional longer notes |
| `completed` | `bool` | — | `False` | Completion status flag |

### Validation Rules

1. `title` MUST be 1-200 characters after stripping whitespace
2. `title` MUST NOT be empty or whitespace-only
3. `description`, if provided, SHOULD NOT exceed 1000 characters
4. `id` MUST be assigned by the system, never user-supplied

### State Transitions

```text
[Created] ──→ id assigned, completed = False
                │
                ├── toggle_complete() ──→ completed = True/False (toggle)
                │
                ├── update(title|description) ──→ fields updated
                │
                └── delete() ──→ removed from manager store
```

### In-Memory Store (TaskManager)

```text
Store type: dict[int, Task]
Key: task.id (auto-incrementing integer)
Value: Task instance

_next_id: int (starts at 1, increments on each add)
```

No relational associations. Single-entity model — no foreign keys, no joins,
no cascade rules needed for Phase I.
