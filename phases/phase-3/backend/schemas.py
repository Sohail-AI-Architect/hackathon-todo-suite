from pydantic import BaseModel, Field
from typing import Optional, List


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    category: Optional[str] = Field(default=None, max_length=100)
    priority: Optional[str] = Field(default=None, max_length=20)
    due_date: Optional[str] = Field(default=None, max_length=50)
    recurrence: Optional[str] = Field(default=None, max_length=20)
    tags: Optional[List[str]] = None


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    category: Optional[str] = Field(default=None, max_length=100)
    priority: Optional[str] = Field(default=None, max_length=20)
    due_date: Optional[str] = Field(default=None, max_length=50)
    recurrence: Optional[str] = Field(default=None, max_length=20)
    tags: Optional[List[str]] = None
    completed: Optional[bool] = None


class TaskResponse(BaseModel):
    id: int
    user_id: str
    title: str
    description: Optional[str] = None
    category: Optional[str] = None
    priority: Optional[str] = None
    due_date: Optional[str] = None
    recurrence: Optional[str] = None
    tags: Optional[List[str]] = None
    completed: bool
    created_at: str
    updated_at: str


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=10000)
    conversation_id: Optional[int] = None
    lang: Optional[str] = Field(default="en", max_length=10)


class ChatResponse(BaseModel):
    reply: str
    conversation_id: int
