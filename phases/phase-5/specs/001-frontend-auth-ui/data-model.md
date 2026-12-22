# Data Model: Next.js Frontend & Authentication

## Frontend TypeScript Types

These types mirror the backend (FastAPI / SQLModel) entities. All types
are defined in `frontend/lib/types.ts` unless otherwise noted.

### User

```typescript
interface User {
  id: string;
  email: string;
  created_at: string;  // ISO 8601
}

// Auth response from Better Auth (returned by sign-in / sign-up)
interface AuthResponse {
  user: User;
  token: string;        // JWT Bearer token
}
```

### Task

```typescript
interface Task {
  id: string;
  title: string;
  description: string | null;
  is_completed: boolean;
  created_at: string;   // ISO 8601
  updated_at: string;   // ISO 8601
}

// Payload for creating a task
interface CreateTaskPayload {
  title: string;        // required, min 1 char
  description?: string; // optional
}

// Payload for updating a task
interface UpdateTaskPayload {
  title?: string;
  description?: string;
  is_completed?: boolean;
}
```

### API Response Wrapper

```typescript
// Standard API response envelope
interface ApiResponse<T> {
  data: T;
  error?: { message: string; code: string };
}
```

## Validation Rules

| Field | Rule |
|-------|------|
| `email` | Valid email format; required |
| `password` | Min 8 characters; required |
| `confirm_password` | Must match `password`; required (sign-up only) |
| `task.title` | Non-empty string; required |
| `task.description` | Optional; max 500 characters |

## State Transitions

### Task Lifecycle

```
Created (is_completed: false)
    → Toggle completion → Completed (is_completed: true)
    → Toggle completion → Active (is_completed: false)
    → Delete → Removed
```

### Auth Lifecycle

```
Unauthenticated
    → Sign-up / Sign-in → Authenticated (JWT stored)
    → Logout / Token expiry → Unauthenticated (redirect to /sign-in)
```
