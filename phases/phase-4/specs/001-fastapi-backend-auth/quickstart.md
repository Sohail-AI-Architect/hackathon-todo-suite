# Quickstart: FastAPI Backend

## Prerequisites

- Python 3.12+
- PostgreSQL (Neon connection string provided)

## Setup

```bash
# 1. Create and activate virtual environment
cd backend
python -m venv .venv
.venv\Scripts\activate  # Windows
# source .venv/bin/activate  # Linux/macOS

# 2. Install dependencies
pip install -r requirements.txt

# 3. Configure environment
cp .env.example .env
# Edit .env with your Neon DB URL and Better Auth secret
```

## Environment Variables (`.env`)

```env
NEON_DB_URL=postgresql://user:password@host:port/dbname?sslmode=require
BETTER_AUTH_SECRET=your-secret-key
BETTER_AUTH_URL=http://localhost:3000/
```

## Development

```bash
uvicorn main:app --reload --port 8000
# API: http://localhost:8000
# Docs: http://localhost:8000/docs
# OpenAPI: http://localhost:8000/openapi.json
```

## Available Scripts

| Command | Description |
|---------|-------------|
| `uvicorn main:app --reload --port 8000` | Development server |
| `uvicorn main:app --port 8000` | Production server |
| `pytest` | Run tests |

## Testing

```bash
# Run all tests
pytest -v

# Run with coverage
pytest --cov=. -v
```

## Project Map

```
backend/
├── main.py           # FastAPI app entry point
├── models.py         # SQLModel table definitions
├── auth.py           # JWT verification dependency
├── schemas.py        # Pydantic request/response models
├── database.py       # Database engine and session
├── .env              # Environment variables
└── requirements.txt  # Python dependencies
```
