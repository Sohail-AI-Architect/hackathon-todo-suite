import asyncio
import os

os.environ["BETTER_AUTH_SECRET"] = "test-secret-for-ws-sync"

import jwt  # noqa: E402
import pytest  # noqa: E402
from fastapi import WebSocketDisconnect  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from main import app, clients  # noqa: E402


def _token(sub: str) -> str:
    return jwt.encode({"sub": sub}, os.environ["BETTER_AUTH_SECRET"], algorithm="HS256")


def test_health():
    client = TestClient(app)
    assert client.get("/health").json() == {"status": "ok"}


def test_dapr_subscribe():
    client = TestClient(app)
    assert client.get("/dapr/subscribe").json() == [
        {"pubsubname": "pubsub", "topic": "tasks", "route": "tasks"}
    ]


def test_broadcast_to_owning_user():
    token = _token("userA")
    with TestClient(app) as client:
        with client.websocket_connect(f"/ws?token={token}") as ws:
            resp = client.post(
                "/tasks",
                json={"type": "task.created", "data": {"id": 1, "user_id": "userA", "title": "Hello"}},
            )
            assert resp.status_code == 200
            msg = ws.receive_text()
            assert "Hello" in msg
    clients.clear()


def test_invalid_token_rejected():
    with TestClient(app) as client:
        with pytest.raises(WebSocketDisconnect) as exc_info:
            with client.websocket_connect("/ws?token=not-a-jwt"):
                pass
        assert exc_info.value.code == 4401


def test_no_cross_user_delivery():
    async def scenario():
        received = []

        class FakeWS:
            async def send_text(self, text):
                received.append(text)

        clients["userA"] = {FakeWS()}

        from main import on_task_event

        class Req:
            def __init__(self, payload):
                self._payload = payload

            async def json(self):
                return self._payload

        await on_task_event(
            Req({"type": "task.updated", "data": {"id": 2, "user_id": "userB", "title": "Secret"}})
        )
        assert received == []

        await on_task_event(
            Req({"type": "task.created", "data": {"id": 1, "user_id": "userA", "title": "Mine"}})
        )
        assert len(received) == 1
        assert "Mine" in received[0]
        clients.clear()

    asyncio.run(scenario())
