from fastapi import FastAPI, Depends, HTTPException, status, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Session, select
from typing import Optional, List

from database import engine, get_session, run_migrations
from models import SQLModel, Task, Conversation, Message
from schemas import TaskCreate, TaskUpdate, TaskResponse, ChatRequest, ChatResponse
from auth import get_current_user
from models import User
from chat_agent import process_chat
from events import publish_task_event

app = FastAPI(title="Task Manager API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://todo-phase5-frontend-inky.vercel.app",
        "http://localhost:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    SQLModel.metadata.create_all(engine)
    run_migrations()


def _serialize_tags(tags: Optional[str]) -> Optional[List[str]]:
    if not tags:
        return None
    return [t.strip() for t in tags.split(",") if t.strip()]


def to_task_response(t: Task) -> TaskResponse:
    return TaskResponse(
        id=t.id,
        user_id=t.user_id,
        title=t.title,
        description=t.description,
        category=t.category,
        priority=t.priority,
        due_date=t.due_date.isoformat() if t.due_date else None,
        recurrence=t.recurrence,
        tags=_serialize_tags(t.tags),
        completed=t.completed,
        created_at=t.created_at.isoformat(),
        updated_at=t.updated_at.isoformat(),
    )


@app.get("/")
def root():
    return {"message": "FastAPI is running successfully", "status": "active"}


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/api/tasks", response_model=dict)
def list_tasks(
    completed: Optional[bool] = Query(None),
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    statement = select(Task).where(Task.user_id == user.id)
    if completed is not None:
        statement = statement.where(Task.completed == completed)
    tasks = session.exec(statement).all()
    return {
        "tasks": [to_task_response(t).model_dump() for t in tasks]
    }


@app.post("/api/tasks", status_code=status.HTTP_201_CREATED, response_model=TaskResponse)
def create_task(
    payload: TaskCreate,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    task = Task(
        user_id=user.id,
        title=payload.title,
        description=payload.description,
        category=payload.category,
        priority=payload.priority.lower() if payload.priority else None,
        due_date=_parse_due_date(payload.due_date),
        recurrence=payload.recurrence.lower() if payload.recurrence else None,
        tags=_serialize_tags_to_str(payload.tags),
    )
    session.add(task)
    session.commit()
    session.refresh(task)
    publish_task_event("create", task)
    return to_task_response(task)


@app.get("/api/tasks/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: int,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    statement = select(Task).where(Task.id == task_id, Task.user_id == user.id)
    task = session.exec(statement).first()
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    return to_task_response(task)


@app.put("/api/tasks/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: int,
    payload: TaskUpdate,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    statement = select(Task).where(Task.id == task_id, Task.user_id == user.id)
    task = session.exec(statement).first()
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")

    if payload.title is not None:
        task.title = payload.title
    if payload.description is not None:
        task.description = payload.description
    if payload.category is not None:
        task.category = payload.category
    if payload.priority is not None:
        task.priority = payload.priority.lower()
    if payload.due_date is not None:
        task.due_date = _parse_due_date(payload.due_date)
    if payload.recurrence is not None:
        task.recurrence = payload.recurrence.lower()
    if payload.tags is not None:
        task.tags = _serialize_tags_to_str(payload.tags)
    if payload.completed is not None:
        task.completed = payload.completed

    session.add(task)
    session.commit()
    session.refresh(task)
    publish_task_event("update", task)
    return to_task_response(task)


@app.delete("/api/tasks/{task_id}")
def delete_task(
    task_id: int,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    statement = select(Task).where(Task.id == task_id, Task.user_id == user.id)
    task = session.exec(statement).first()
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")

    session.delete(task)
    session.commit()
    publish_task_event("delete", task)
    return {"message": "Task deleted successfully"}


@app.patch("/api/tasks/{task_id}/complete", response_model=TaskResponse)
def toggle_complete(
    task_id: int,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    statement = select(Task).where(Task.id == task_id, Task.user_id == user.id)
    task = session.exec(statement).first()
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")

    task.completed = not task.completed
    session.add(task)
    session.commit()
    session.refresh(task)
    publish_task_event("complete", task)
    return to_task_response(task)


@app.get("/api/{user_id}/conversations", response_model=dict)
def list_conversations(
    user_id: str,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    if user.id != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="User ID mismatch")
    statement = (
        select(Conversation)
        .where(Conversation.user_id == user.id)
        .order_by(Conversation.updated_at.desc())
    )
    conversations = session.exec(statement).all()
    return {
        "conversations": [
            {
                "id": c.id,
                "title": c.title or "New Chat",
                "created_at": c.created_at.isoformat(),
                "updated_at": c.updated_at.isoformat(),
            }
            for c in conversations
        ]
    }


@app.get("/api/{user_id}/conversations/{conversation_id}", response_model=dict)
def get_conversation(
    user_id: str,
    conversation_id: int,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    if user.id != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="User ID mismatch")
    statement = select(Conversation).where(
        Conversation.id == conversation_id,
        Conversation.user_id == user.id,
    )
    conversation = session.exec(statement).first()
    if not conversation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")

    msgs = session.exec(
        select(Message)
        .where(Message.conversation_id == conversation.id)
        .order_by(Message.created_at.asc())
    ).all()
    return {
        "conversation_id": conversation.id,
        "title": conversation.title or "New Chat",
        "messages": [
            {
                "role": m.role,
                "content": m.content,
                "created_at": m.created_at.isoformat(),
            }
            for m in msgs
        ],
    }


@app.post("/api/{user_id}/chat", status_code=status.HTTP_201_CREATED, response_model=ChatResponse)
def chat(
    user_id: str,
    payload: ChatRequest,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    if user.id != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User ID mismatch",
        )

    if payload.conversation_id:
        statement = select(Conversation).where(
            Conversation.id == payload.conversation_id,
            Conversation.user_id == user.id,
        )
        conversation = session.exec(statement).first()
        if not conversation:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Conversation not found",
            )
    else:
        conversation = Conversation(user_id=user.id, title=payload.message[:60])
        session.add(conversation)
        session.commit()
        session.refresh(conversation)

    user_message = Message(
        conversation_id=conversation.id,
        role="user",
        content=payload.message,
    )
    session.add(user_message)
    session.commit()

    try:
        reply = process_chat(payload.message, conversation, session, user)
    except Exception as e:
        session.rollback()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"AI service is temporarily unavailable. Please try again later.",
        )

    assistant_message = Message(
        conversation_id=conversation.id,
        role="assistant",
        content=reply,
    )
    session.add(assistant_message)
    session.commit()

    return ChatResponse(reply=reply, conversation_id=conversation.id)


def _parse_due_date(value: Optional[str]):
    from datetime import datetime, timezone
    if not value:
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except (ValueError, TypeError):
        try:
            return datetime.fromisoformat(value).replace(tzinfo=timezone.utc)
        except (ValueError, TypeError):
            return None


def _serialize_tags_to_str(tags: Optional[List[str]]) -> Optional[str]:
    if tags is None:
        return None
    cleaned = [str(t).strip() for t in tags if str(t).strip()]
    return ", ".join(cleaned) if cleaned else None

