import json
from datetime import datetime, timezone
from typing import Optional, List
from sqlmodel import Session, select
from models import Task, User
from schemas import TaskCreate, TaskUpdate

VALID_PRIORITIES = {"high", "medium", "low"}
VALID_RECURRENCES = {"daily", "weekly", "monthly"}


def _parse_due_date(value: Optional[str]) -> Optional[datetime]:
    if not value:
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except (ValueError, TypeError):
        try:
            return datetime.fromisoformat(value).replace(tzinfo=timezone.utc)
        except (ValueError, TypeError):
            return None


def _serialize_tags(tags: Optional[List[str]]) -> Optional[str]:
    if tags is None:
        return None
    cleaned = [str(t).strip() for t in tags if str(t).strip()]
    return ", ".join(cleaned) if cleaned else None


def _deserialize_tags(tags: Optional[str]) -> Optional[List[str]]:
    if not tags:
        return None
    return [t.strip() for t in tags.split(",") if t.strip()]


def add_task(
    session: Session,
    user: User,
    title: str,
    description: Optional[str] = None,
    category: Optional[str] = None,
    priority: Optional[str] = None,
    due_date: Optional[str] = None,
    recurrence: Optional[str] = None,
    tags: Optional[List[str]] = None,
) -> str:
    if not title or len(title) > 200:
        return json.dumps({"success": False, "error": "Title is required and must be 200 characters or less"})
    if description and len(description) > 1000:
        return json.dumps({"success": False, "error": "Description must be 1000 characters or less"})
    if priority and priority.lower() not in VALID_PRIORITIES:
        return json.dumps({"success": False, "error": "Priority must be one of: High, Medium, Low"})
    if recurrence and recurrence.lower() not in VALID_RECURRENCES:
        return json.dumps({"success": False, "error": "Recurrence must be one of: Daily, Weekly, Monthly"})

    parsed_due = _parse_due_date(due_date)
    task = Task(
        user_id=user.id,
        title=title,
        description=description,
        category=category,
        priority=priority.lower() if priority else None,
        due_date=parsed_due,
        recurrence=recurrence.lower() if recurrence else None,
        tags=_serialize_tags(tags),
    )
    session.add(task)
    session.commit()
    session.refresh(task)

    return json.dumps({
        "success": True,
        "task": {
            "id": task.id,
            "title": task.title,
            "description": task.description,
            "category": task.category,
            "priority": task.priority,
            "due_date": task.due_date.isoformat() if task.due_date else None,
            "recurrence": task.recurrence,
            "tags": _deserialize_tags(task.tags),
            "completed": task.completed,
            "created_at": task.created_at.isoformat(),
        },
        "message": f"Task '{task.title}' created successfully.",
    })


def list_tasks(session: Session, user: User, completed: Optional[bool] = None) -> str:
    statement = select(Task).where(Task.user_id == user.id)
    if completed is not None:
        statement = statement.where(Task.completed == completed)
    tasks = session.exec(statement).all()

    return json.dumps({
        "success": True,
        "tasks": [
            {
                "id": t.id,
                "title": t.title,
                "description": t.description,
                "category": t.category,
                "priority": t.priority,
                "due_date": t.due_date.isoformat() if t.due_date else None,
                "recurrence": t.recurrence,
                "tags": _deserialize_tags(t.tags),
                "completed": t.completed,
                "created_at": t.created_at.isoformat(),
            }
            for t in tasks
        ],
        "count": len(tasks),
    })


def complete_task(session: Session, user: User, task_id: int) -> str:
    statement = select(Task).where(Task.id == task_id, Task.user_id == user.id)
    task = session.exec(statement).first()
    if not task:
        return json.dumps({"success": False, "error": "Task not found or does not belong to you"})

    task.completed = True
    session.add(task)
    session.commit()
    session.refresh(task)

    return json.dumps({
        "success": True,
        "task": {
            "id": task.id,
            "title": task.title,
            "completed": task.completed,
            "updated_at": task.updated_at.isoformat(),
        },
        "message": f"Task '{task.title}' marked as complete.",
    })


def delete_task(session: Session, user: User, task_id: int) -> str:
    statement = select(Task).where(Task.id == task_id, Task.user_id == user.id)
    task = session.exec(statement).first()
    if not task:
        return json.dumps({"success": False, "error": "Task not found or does not belong to you"})

    title = task.title
    session.delete(task)
    session.commit()

    return json.dumps({
        "success": True,
        "message": f"Task '{title}' deleted successfully.",
    })


def update_task(
    session: Session,
    user: User,
    task_id: int,
    title: Optional[str] = None,
    description: Optional[str] = None,
    category: Optional[str] = None,
    priority: Optional[str] = None,
    due_date: Optional[str] = None,
    recurrence: Optional[str] = None,
    tags: Optional[List[str]] = None,
    completed: Optional[bool] = None,
) -> str:
    statement = select(Task).where(Task.id == task_id, Task.user_id == user.id)
    task = session.exec(statement).first()
    if not task:
        return json.dumps({"success": False, "error": "Task not found or does not belong to you"})

    if title is not None:
        if len(title) == 0 or len(title) > 200:
            return json.dumps({"success": False, "error": "Title must be between 1 and 200 characters"})
        task.title = title
    if description is not None:
        if len(description) > 1000:
            return json.dumps({"success": False, "error": "Description must be 1000 characters or less"})
        task.description = description
    if category is not None:
        if len(category) > 100:
            return json.dumps({"success": False, "error": "Category must be 100 characters or less"})
        task.category = category
    if priority is not None:
        if priority.lower() not in VALID_PRIORITIES:
            return json.dumps({"success": False, "error": "Priority must be one of: High, Medium, Low"})
        task.priority = priority.lower()
    if due_date is not None:
        parsed_due = _parse_due_date(due_date)
        if not parsed_due:
            return json.dumps({"success": False, "error": "Invalid due date format. Use YYYY-MM-DD."})
        task.due_date = parsed_due
    if recurrence is not None:
        if recurrence.lower() not in VALID_RECURRENCES:
            return json.dumps({"success": False, "error": "Recurrence must be one of: Daily, Weekly, Monthly"})
        task.recurrence = recurrence.lower()
    if tags is not None:
        task.tags = _serialize_tags(tags)
    if completed is not None:
        task.completed = completed

    session.add(task)
    session.commit()
    session.refresh(task)

    return json.dumps({
        "success": True,
        "task": {
            "id": task.id,
            "title": task.title,
            "description": task.description,
            "category": task.category,
            "priority": task.priority,
            "due_date": task.due_date.isoformat() if task.due_date else None,
            "recurrence": task.recurrence,
            "tags": _deserialize_tags(task.tags),
            "completed": task.completed,
            "updated_at": task.updated_at.isoformat(),
        },
        "message": "Task updated successfully.",
    })


MCP_TOOLS = {
    "add_task": {
        "name": "add_task",
        "description": "Create a new task for the current user. Input: {'title': string (required), 'description'?: string, 'category'?: string, 'priority'?: 'High'|'Medium'|'Low', 'due_date'?: 'YYYY-MM-DD', 'recurrence'?: 'Daily'|'Weekly'|'Monthly', 'tags'?: [string]}. Output: success status and created task.",
        "handler": add_task,
    },
    "list_tasks": {
        "name": "list_tasks",
        "description": "List all tasks for the current user, optionally filtered by completion status. Input: {'completed'?: boolean}. Output: task list with count.",
        "handler": list_tasks,
    },
    "complete_task": {
        "name": "complete_task",
        "description": "Mark a task as completed. Input: {'task_id': integer}. Output: success status and updated task.",
        "handler": complete_task,
    },
    "delete_task": {
        "name": "delete_task",
        "description": "Delete a task permanently. Input: {'task_id': integer}. Output: success status.",
        "handler": delete_task,
    },
    "update_task": {
        "name": "update_task",
        "description": "Update a task's title, description, category, priority, due date, recurrence, tags, or completion status. Input: {'task_id': integer, 'title'?: string, 'description'?: string, 'category'?: string, 'priority'?: 'High'|'Medium'|'Low', 'due_date'?: 'YYYY-MM-DD', 'recurrence'?: 'Daily'|'Weekly'|'Monthly', 'tags'?: [string], 'completed'?: boolean}. Output: success status and updated task.",
        "handler": update_task,
    },
}
