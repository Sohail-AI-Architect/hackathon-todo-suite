# Research: FastAPI Backend, Neon DB & JWT Authentication

## Technology Decisions

### FastAPI with Uvicorn

- **Decision**: FastAPI with uvicorn ASGI server for the API layer.
- **Rationale**: FastAPI provides automatic OpenAPI docs, Pydantic
  integration, async support, and dependency injection — all mandated
  by the constitution. Uvicorn is the standard ASGI server for FastAPI.
- **Alternatives considered**: Django REST Framework (heavier, more
  boilerplate), Flask (lacks automatic validation and docs).

### SQLModel with Neon PostgreSQL

- **Decision**: SQLModel ORM with Neon Serverless PostgreSQL.
- **Rationale**: SQLModel combines SQLAlchemy and Pydantic into one
  library, reducing model duplication. Neon provides serverless
  PostgreSQL with connection pooling.
- **Alternatives considered**: SQLAlchemy directly (more verbose),
  Tortoise ORM (async-only, fewer integrations), raw SQL (no migrations).

### PyJWT for Token Verification

- **Decision**: PyJWT library for JWT token decoding and verification.
- **Rationale**: PyJWT is the most widely used JWT library in Python. It
  supports HS256 (the algorithm used by Better Auth) and provides
  straightforward token decoding with signature verification.
- **Alternatives considered**: python-jose (less actively maintained),
  Authlib (heavier, more features than needed).

### Pydantic for Request/Response Validation

- **Decision**: Pydantic v2 models for all request/response schemas.
- **Rationale**: Pydantic is built into FastAPI and SQLModel. Using it
  for schema validation ensures type safety and automatic OpenAPI schema
  generation.
- **Alternatives considered**: Marshmallow (external, more boilerplate),
  manual validation (error-prone).

### Testing with pytest + httpx

- **Decision**: pytest with httpx (FastAPI TestClient) for API testing.
- **Rationale**: FastAPI's TestClient wraps httpx and provides a
  synchronous testing interface. pytest is the standard Python test
  runner.
- **Alternatives considered**: unittest (more verbose), requests directly
  (requires running server).
