# Data Model: AI-Powered Todo Chatbot

**Created**: 2026-07-30 | **Feature**: 002-ai-todo-chatbot

## Entity Relationship

```
User (existing)
  │
  ├── has many ── Task (existing)
  │
  └── has many ── Conversation (new)
                      │
                      └── has many ── Message (new)
```

## New Entities

### Conversation

A persistent chat session belonging to a single user.

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | int | PK, auto-increment | Unique identifier |
| user_id | str | FK → users.id, NOT NULL, indexed | Owner of this conversation |
| title | str | max_length=200, nullable | Auto-generated title from first message or user-set label |
| created_at | datetime | NOT NULL, default=now | When the conversation started |
| updated_at | datetime | NOT NULL, auto-update | When the last message was exchanged |

**Relationships**:
- Belongs to a User (many-to-one)
- Has many Messages (one-to-many)

**Indexes**: (user_id, updated_at DESC) — for listing recent conversations per user

### Message

An individual exchange within a conversation.

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | int | PK, auto-increment | Unique identifier |
| conversation_id | int | FK → conversations.id, NOT NULL, indexed | Parent conversation |
| role | str | NOT NULL, values: "user" \| "assistant" \| "system" | Who sent the message |
| content | str | NOT NULL | Message text content |
| created_at | datetime | NOT NULL, default=now | When the message was created |

**Relationships**:
- Belongs to a Conversation (many-to-one)

**Indexes**: (conversation_id, created_at ASC) — for ordered retrieval of conversation history

## Existing Entities (Referenced)

### User (from 001-fastapi-backend-auth)

| Field | Type | Constraints |
|-------|------|-------------|
| id | str | PK (UUID from JWT sub) |
| email | str | UNIQUE, NOT NULL |
| name | str | NOT NULL |

### Task (from 001-fastapi-backend-auth)

| Field | Type | Constraints |
|-------|------|-------------|
| id | int | PK, auto-increment |
| user_id | str | FK → users.id, NOT NULL |
| title | str | max_length=200, NOT NULL |
| description | str | max_length=1000, nullable |
| completed | bool | default=False |
| created_at | datetime | NOT NULL |
| updated_at | datetime | NOT NULL |

## Validation Rules

- **Conversation.title**: Optional, max 200 chars. Auto-generated from conversation context if not provided.
- **Message.role**: Must be one of "user", "assistant", or "system". No other values accepted.
- **Message.content**: Required, non-empty, max 100000 chars (to accommodate long LLM responses).
- **Conversation.user_id**: Must reference an existing User; enforced by FK constraint.
- **Message.conversation_id**: Must reference an existing Conversation; enforced by FK constraint with CASCADE delete.

## State Transitions

- **Conversation**: Created → Active (receiving messages) → No terminal state (persists indefinitely).
- **Message**: Immutable once created. No update or delete of individual messages.
- **Conversation deletion**: CASCADE deletes all associated Messages.

## SQLModel Definitions (Conceptual)

```python
class Conversation(SQLModel, table=True):
    __tablename__ = "conversations"
    id: int | None = Field(default=None, primary_key=True)
    user_id: str = Field(foreign_key="users.id", nullable=False, index=True)
    title: str | None = Field(default=None, max_length=200)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
        sa_column_kwargs={"onupdate": lambda: datetime.now(timezone.utc)}
    )
    messages: list["Message"] = Relationship(back_populates="conversation")

class Message(SQLModel, table=True):
    __tablename__ = "messages"
    id: int | None = Field(default=None, primary_key=True)
    conversation_id: int = Field(foreign_key="conversations.id", nullable=False, index=True)
    role: str = Field(nullable=False)  # "user", "assistant", "system"
    content: str = Field(nullable=False)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    conversation: Conversation = Relationship(back_populates="messages")
```
