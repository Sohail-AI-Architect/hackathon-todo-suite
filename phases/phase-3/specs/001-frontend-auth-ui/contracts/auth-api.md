# Auth API Contracts

Base URL: `http://localhost:8000/api/auth`

## POST /api/auth/signup

Register a new user account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securepass123",
  "confirm_password": "securepass123"
}
```

**Success Response (201):**
```json
{
  "user": {
    "id": "uuid-string",
    "email": "user@example.com",
    "created_at": "2026-07-29T12:00:00Z"
  },
  "token": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Error Responses:**
- `400` — Validation error (missing fields, password too short, email taken)
- `409` — Email already registered

## POST /api/auth/signin

Authenticate an existing user.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securepass123"
}
```

**Success Response (200):**
```json
{
  "user": {
    "id": "uuid-string",
    "email": "user@example.com",
    "created_at": "2026-07-29T12:00:00Z"
  },
  "token": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Error Responses:**
- `400` — Validation error
- `401` — Invalid credentials

## POST /api/auth/logout

Invalidate the current session.

**Headers:** `Authorization: Bearer <token>`

**Success Response (200):**
```json
{
  "message": "Logged out successfully"
}
```

**Error Responses:**
- `401` — Missing or invalid token
