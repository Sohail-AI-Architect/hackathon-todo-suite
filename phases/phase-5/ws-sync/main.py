import json
import os
from typing import Dict, Set

import jwt
from fastapi import FastAPI, Request, WebSocket, WebSocketDisconnect

app = FastAPI(title="ws-sync", version="1.0.0")

SECRET = os.getenv("BETTER_AUTH_SECRET", "")
ALGORITHM = "HS256"

# user_id -> connected WebSockets (per-replica registry; see research.md §8)
clients: Dict[str, Set[WebSocket]] = {}


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/dapr/subscribe")
def dapr_subscribe():
    return [{"pubsubname": "pubsub", "topic": "tasks", "route": "tasks"}]


@app.post("/tasks")
async def on_task_event(request: Request):
    payload = await request.json()
    data = payload.get("data", payload)
    user_id = data.get("user_id") if isinstance(data, dict) else None
    if user_id and user_id in clients:
        text = json.dumps({"type": payload.get("type", "task.event"), "data": data})
        dead: Set[WebSocket] = set()
        for ws in list(clients[user_id]):
            try:
                await ws.send_text(text)
            except Exception:  # noqa: BLE001
                dead.add(ws)
        if dead:
            clients[user_id].difference_update(dead)
    return {"status": "success"}


@app.websocket("/ws")
async def ws_endpoint(ws: WebSocket, token: str = ""):
    try:
        decoded = jwt.decode(token, SECRET, algorithms=[ALGORITHM])
        user_id = decoded.get("sub") or decoded.get("user_id")
    except Exception:  # noqa: BLE001
        user_id = None
    if not user_id:
        await ws.close(code=4401)
        return
    await ws.accept()
    clients.setdefault(user_id, set()).add(ws)
    try:
        while True:
            await ws.receive_text()
    except WebSocketDisconnect:
        pass
    finally:
        clients.get(user_id, set()).discard(ws)
