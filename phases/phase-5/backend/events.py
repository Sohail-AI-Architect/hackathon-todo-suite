import json
import os
import urllib.request
import uuid
from datetime import datetime, timezone

TOPIC = "tasks"
PUBSUB_NAME = "pubsub"
DAPR_HTTP_PORT = os.getenv("DAPR_HTTP_PORT", "3500")

_EVENT_TYPES = {
    "create": "task.created",
    "update": "task.updated",
    "complete": "task.completed",
    "delete": "task.deleted",
}


def publish_task_event(action: str, task) -> None:
    """Publish a CloudEvent for a task lifecycle change via the Dapr sidecar.

    Non-fatal on failure: if the sidecar is unavailable (e.g. local dev without
    Dapr), the DB operation already succeeded and the publish is logged + skipped.
    """
    if action not in _EVENT_TYPES:
        return
    event = {
        "specversion": "1.0",
        "id": str(uuid.uuid4()),
        "source": "todo-backend",
        "type": _EVENT_TYPES[action],
        "subject": f"tasks/{task.id}",
        "time": datetime.now(timezone.utc).isoformat(),
        "datacontenttype": "application/json",
        "data": {
            "id": task.id,
            "user_id": task.user_id,
            "title": task.title,
            "completed": task.completed,
            "recurrence": task.recurrence,
            "priority": task.priority,
            "due_date": task.due_date.isoformat() if task.due_date else None,
        },
    }
    body = json.dumps(event).encode("utf-8")
    url = f"http://localhost:{DAPR_HTTP_PORT}/v1.0/publish/{PUBSUB_NAME}/{TOPIC}"
    req = urllib.request.Request(
        url,
        data=body,
        method="POST",
        headers={"Content-Type": "application/cloudevents+json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=3) as resp:
            if resp.status not in (200, 204):
                print(f"[events] publish {action} -> HTTP {resp.status}")
    except Exception as exc:  # noqa: BLE001
        print(f"[events] publish {action} skipped (Dapr unavailable?): {exc}")
