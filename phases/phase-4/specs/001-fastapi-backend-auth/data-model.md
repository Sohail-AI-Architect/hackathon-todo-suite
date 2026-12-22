# Data Model: FastAPI Backend, Neon DB & JWT Authentication

## Entity-Relationship

```
User (1) ──── has many ────> Task (N)
user_id (FK) references User.id
```

## SQLModel Table Definitions

### User

| Column   | Type   | Constraints       |
|----------|--------|-------------------|
| id       | String | Primary Key       |
| email    | String | Unique, Not Null  |
| name     | String | Not Null          |
| tasks    | List   | Relationship to Task (back_populates="owner") |

**Notes**: The User table is populated on first access when a JWT
references a user ID not yet in the database (user sync from Better Auth).

### Task

| Column      | Type      | Constraints                         |
|-------------|-----------|-------------------------------------|
| id          | Integer   | Primary Key, Auto-increment         |
| user_id     | String    | Foreign Key to User.id, Not Null    |
| title       | String    | Required, Max 200 chars             |
| description | Text      | Optional, Max 1000 chars            |
| completed   | Boolean   | Default: False                      |
| created_at  | DateTime  | Default: utcnow(), Non-nullable     |
| updated_at  | DateTime  | Default: utcnow(), On-update update |

**Relationships**:
- `owner`: back-reference to User (`back_populates="tasks"`)

## Validation Rules

| Field            | Rule                        |
|------------------|-----------------------------|
| `user_id`        | Extracted from JWT; never from request body |
| `title`          | Required, 1-200 chars       |
| `description`    | Optional, max 1000 chars    |
| `completed`      | Boolean; toggled via PATCH  |

## State Transitions

```
Task (completed: false)
  → PATCH /complete → completed: true
  → PUT (is_completed: true) → completed: true
  → PUT (is_completed: false) → completed: false
  → DELETE → removed
```
