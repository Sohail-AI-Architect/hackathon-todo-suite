import json
import urllib.error
from unittest import mock

from events import publish_task_event


class FakeTask:
    def __init__(
        self,
        task_id=42,
        user_id="u1",
        title="Buy groceries",
        completed=False,
        recurrence="daily",
        priority="high",
        due_date=None,
    ):
        self.id = task_id
        self.user_id = user_id
        self.title = title
        self.completed = completed
        self.recurrence = recurrence
        self.priority = priority
        self.due_date = due_date


def test_publish_task_event_posts_cloudevent():
    with mock.patch("events.urllib.request.urlopen") as urlopen:
        urlopen.return_value.__enter__.return_value.status = 204
        publish_task_event("create", FakeTask())

    req = urlopen.call_args.args[0]
    assert req.full_url.endswith("/v1.0/publish/pubsub/tasks")
    assert req.get_method() == "POST"
    body = json.loads(req.data)
    assert body["specversion"] == "1.0"
    assert body["type"] == "task.created"
    assert body["source"] == "todo-backend"
    assert body["subject"] == "tasks/42"
    assert body["data"]["id"] == 42
    assert body["data"]["user_id"] == "u1"
    assert body["data"]["title"] == "Buy groceries"


def test_unknown_action_does_not_publish():
    with mock.patch("events.urllib.request.urlopen") as urlopen:
        publish_task_event("banana", FakeTask())
    urlopen.assert_not_called()


def test_publish_failure_is_nonfatal():
    with mock.patch(
        "events.urllib.request.urlopen", side_effect=urllib.error.URLError("dapr down")
    ):
        publish_task_event("update", FakeTask())
