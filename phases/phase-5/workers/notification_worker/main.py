import asyncio

from dapr.aio.clients import DaprClient
from dapr.clients.grpc._response import TopicEventResponse

from common.events import PUBSUB_NAME, TASK_COMPLETED, TASK_UPDATED, TOPIC, TaskEvent
from .logic import insert_notification

_MESSAGE = {TASK_UPDATED: "Task updated", TASK_COMPLETED: "Task completed"}


async def handle_event(message) -> TopicEventResponse:
    data = message.data()
    if not isinstance(data, dict):
        return TopicEventResponse("drop")
    try:
        event = TaskEvent(**data)
    except Exception:
        return TopicEventResponse("drop")

    etype = message.type()
    if etype not in _MESSAGE:
        return TopicEventResponse("success")

    try:
        created = insert_notification(event.user_id, event.id, _MESSAGE[etype], etype)
        if not created:
            print(f"notification: duplicate skipped for task {event.id} ({etype})")
        return TopicEventResponse("success")
    except Exception as exc:
        print(f"notification: insert failed for task {event.id}: {exc}")
        return TopicEventResponse("retry")


async def run() -> None:
    async with DaprClient() as client:
        close = await client.subscribe_with_handler(PUBSUB_NAME, TOPIC, handle_event)
        print("notification-worker subscribed to topic 'tasks'")
        try:
            await asyncio.Event().wait()
        finally:
            await close()


if __name__ == "__main__":
    asyncio.run(run())
