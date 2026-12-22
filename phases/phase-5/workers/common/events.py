from typing import Optional

from pydantic import BaseModel

PUBSUB_NAME = "pubsub"
TOPIC = "tasks"

TASK_CREATED = "task.created"
TASK_UPDATED = "task.updated"
TASK_COMPLETED = "task.completed"
TASK_DELETED = "task.deleted"


class TaskEvent(BaseModel):
    """Validated CloudEvent `data` payload for task lifecycle events.

    Every publisher (backend) and subscriber (workers, ws-sync) validates against
    this model so malformed events are dropped with a logged error (AC-003).
    `user_id` is the isolation key (UI-001).
    """

    id: int
    user_id: str
    title: str
    completed: bool = False
    recurrence: Optional[str] = None
    priority: Optional[str] = None
    due_date: Optional[str] = None
