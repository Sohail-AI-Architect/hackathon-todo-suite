# Quickstart: AI-Powered Todo Chatbot

**Created**: 2026-07-30 | **Feature**: 002-ai-todo-chatbot

## Prerequisites

- All dependencies from Phases 1 & 2 (Python 3.12+, FastAPI, SQLModel, Node.js 18+, etc.)
- A Groq API key: [Get one here](https://console.groq.com/keys)

## Environment Setup

### 1. Backend Environment Variables

Add the following to `backend/.env`:

```env
GROQ_API_KEY=gsk_your_api_key_here
```

### 2. Install Backend Dependencies

```bash
cd backend
pip install groq mcp httpx
```

### 3. Install Frontend Dependencies

```bash
cd frontend
npm install
```

No additional NPM packages required (chat UI uses existing Tailwind CSS).

## Running

### Start Backend

```bash
cd backend
uvicorn main:app --reload --port 8000
```

### Start Frontend

```bash
cd frontend
npm run dev
```

## Verify

1. Open the frontend at http://localhost:3000
2. Sign in or create an account
3. Navigate to the Chat page
4. Type "Add a task to buy groceries"
5. Verify the AI confirms and the task appears in the task list

## API Test (curl)

```bash
# First, get a JWT token via signin
# Then use it to send a chat message
curl -X POST http://localhost:8000/api/{user_id}/chat \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"message": "Add a task to buy groceries"}'
```
