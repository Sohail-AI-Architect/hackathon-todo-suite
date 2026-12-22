import asyncio
import json
import os
import uuid
from datetime import datetime, timezone

from dapr.aio.clients import DaprClient
from dapr.clients.grpc._response import TopicEventResponse

from common.db import get_connection
from common.events import (
    PUBSUB_NAME,
    TASK_CREATED,
    TASK_DELETED,
    TASK_UPDATED,
    TOPIC,
    TaskEvent,
)
from .scheduler import advance_iso, compute_next_run, normalize_recurrence

STATESTORE = "statestore"
LOCK_STORE = "job-scheduler"  # PostgreSQL lock store guarding cross-replica firing
INDEX_KEY = "recurring-index"
LOOP_INTERVAL_SECONDS = 60
LOCK_EXPIRY_SECONDS = 55

INDEX_MAX_ATTEMPTS = 5


def _owner() -> str:
    return os.getenv("HOSTNAME", "recurring-worker")


def _record_key(task_id: int) -> str:
    return f"recurring:{task_id}"


def _load_task(task_id: int, user_id: str):
    with get_connection() as conn, conn.cursor() as cur:
        cur.execute(
            "SELECT user_id, title, description, category, priority, due_date, recurrence,"
            " tags FROM tasks WHERE id = %s AND user_id = %s",
            (task_id, user_id),
        )
        return cur.fetchone()


def _insert_task(record: dict, due_date: str) -> int:
    with get_connection() as conn, conn.cursor() as cur:
        cur.execute(
            "INSERT INTO tasks (user_id, title, description, category, priority, due_date,"
            " recurrence, tags, completed, created_at, updated_at)"
            " VALUES (%s, %s, %s, %s, %s, %s, %s, %s, FALSE, NOW(), NOW()) RETURNING id",
            (
                record["user_id"],
                record["title"],
                record.get("description"),
                record.get("category"),
                record.get("priority"),
                due_date,
                record["recurrence"],
                record.get("tags"),
            ),
        )
        return cur.fetchone()["id"]


async def _get_index(client) -> list:
    resp = await client.get_state(STATESTORE, INDEX_KEY)
    if not resp.data:
        return []
    return json.loads(resp.data)


async def _add_to_index(client, task_id: int) -> None:
    for _ in range(INDEX_MAX_ATTEMPTS):
        resp = await client.get_state(STATESTORE, INDEX_KEY)
        ids = json.loads(resp.data) if resp.data else []
        if task_id in ids:
            return
        ids.append(task_id)
        try:
            await client.save_state(STATESTORE, INDEX_KEY, json.dumps(ids), etag=resp.etag)
            return
        except Exception:  # noqa: BLE001 - etag conflict, retry read-modify-write
            continue


async def _remove_from_index(client, task_id: int) -> None:
    for _ in range(INDEX_MAX_ATTEMPTS):
        resp = await client.get_state(STATESTORE, INDEX_KEY)
        if not resp.data:
            return
        ids = json.loads(resp.data)
        if task_id not in ids:
            return
        ids.remove(task_id)
        try:
            await client.save_state(STATESTORE, INDEX_KEY, json.dumps(ids), etag=resp.etag)
            return
        except Exception:  # noqa: BLE001 - etag conflict, retry read-modify-write
            continue


async def _register_recurrence(client, event: TaskEvent) -> None:
    row = _load_task(event.id, event.user_id)
    if not row:
        return
    recurrence = normalize_recurrence(event.recurrence)
    if not recurrence:
        await _remove_record(client, event.id)
        return
    record = {
        "user_id": row["user_id"],
        "title": row["title"],
        "description": row["description"],
        "category": row["category"],
        "priority": row["priority"],
        "tags": row["tags"],
        "recurrence": recurrence,
        "last_due": row["due_date"].isoformat() if row["due_date"] else None,
        "next_run": compute_next_run(recurrence),
    }
    key = _record_key(event.id)
    try:
        await client.save_state(STATESTORE, key, json.dumps(record))
        await _add_to_index(client, event.id)
        print(f"recurring: registered task {event.id} ({recurrence})")
    except Exception as exc:  # noqa: BLE001
        print(f"recurring: register failed for task {event.id}: {exc}")


async def _remove_record(client, task_id: int) -> None:
    key = _record_key(task_id)
    try:
        await client.delete_state(STATESTORE, key)
    except Exception as exc:  # noqa: BLE001
        print(f"recurring: delete state failed for task {task_id}: {exc}")
    await _remove_from_index(client, task_id)


async def _publish_new_task(client, record: dict, new_id: int, due_date: str) -> None:
    event = {
        "specversion": "1.0",
        "id": str(uuid.uuid4()),
        "source": "recurring-worker",
        "type": "task.created",
        "subject": f"tasks/{new_id}",
        "time": datetime.now(timezone.utc).isoformat(),
        "datacontenttype": "application/json",
        "data": {
            "id": new_id,
            "user_id": record["user_id"],
            "title": record["title"],
            "completed": False,
            "recurrence": record["recurrence"],
            "priority": record.get("priority"),
            "due_date": due_date,
        },
    }
    try:
        await client.publish_event(
            PUBSUB_NAME,
            TOPIC,
            json.dumps(event).encode("utf-8"),
            data_content_type="application/cloudevents+json",
        )
    except Exception as exc:  # noqa: BLE001
        print(f"recurring: publish failed for new task {new_id}: {exc}")


async def _save_record(client, key: str, record: dict, etag: str) -> None:
    try:
        await client.save_state(STATESTORE, key, json.dumps(record), etag=etag)
    except Exception as exc:  # noqa: BLE001 - another replica advanced it
        print(f"recurring: etag CAS failed for {key}: {exc}")


async def _maybe_fire(client, task_id: int, now: datetime) -> None:
    key = _record_key(task_id)
    resp = await client.get_state(STATESTORE, key)
    if not resp.data:
        return
    record = json.loads(resp.data)
    next_run = record.get("next_run")
    if not next_run or datetime.fromisoformat(next_run) > now:
        return

    lock = await client.try_lock(LOCK_STORE, key, _owner(), LOCK_EXPIRY_SECONDS)
    if not lock.success:
        return
    async with lock:
        new_due = advance_iso(record.get("last_due"), record["recurrence"])
        new_id = _insert_task(record, new_due)
        await _publish_new_task(client, record, new_id, new_due)
        record["last_due"] = new_due
        record["next_run"] = compute_next_run(record["recurrence"])
        await _save_record(client, key, record, resp.etag)
        print(f"recurring: fired task {task_id} -> new task {new_id}")


async def scheduler_loop(client) -> None:
    while True:
        await asyncio.sleep(LOOP_INTERVAL_SECONDS)
        now = datetime.now(timezone.utc)
        try:
            index = await _get_index(client)
        except Exception as exc:  # noqa: BLE001
            print(f"recurring: index read failed: {exc}")
            continue
        for task_id in index:
            try:
                await _maybe_fire(client, task_id, now)
            except Exception as exc:  # noqa: BLE001
                print(f"recurring: error for task {task_id}: {exc}")


def _make_handler(client):
    async def handle_event(message) -> TopicEventResponse:
        data = message.data()
        if not isinstance(data, dict):
            return TopicEventResponse("drop")
        try:
            event = TaskEvent(**data)
        except Exception:
            return TopicEventResponse("drop")

        etype = message.type()
        try:
            if etype == TASK_DELETED:
                await _remove_record(client, event.id)
            elif etype in (TASK_CREATED, TASK_UPDATED):
                await _register_recurrence(client, event)
            return TopicEventResponse("success")
        except Exception as exc:  # noqa: BLE001
            print(f"recurring: handler error {etype}: {exc}")
            return TopicEventResponse("retry")

    return handle_event


async def run() -> None:
    async with DaprClient() as client:
        handler = _make_handler(client)
        close = await client.subscribe_with_handler(PUBSUB_NAME, TOPIC, handler)
        loop_task = asyncio.create_task(scheduler_loop(client))
        print("recurring-worker subscribed to topic 'tasks'; scheduler loop started")
        try:
            await asyncio.Event().wait()
        finally:
            loop_task.cancel()
            await close()


if __name__ == "__main__":
    asyncio.run(run())
