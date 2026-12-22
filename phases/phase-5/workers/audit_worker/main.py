import asyncio

from dapr.aio.clients import DaprClient
from dapr.clients.grpc._response import TopicEventResponse

from common.events import PUBSUB_NAME, TOPIC, TaskEvent
from .logic import insert_audit


async def handle_event(message) -> TopicEventResponse:
    data = message.data()
    if not isinstance(data, dict):
        return TopicEventResponse("drop")
    try:
        TaskEvent(**data)
    except Exception:
        return TopicEventResponse("drop")
    try:
        insert_audit(message.type(), data)
        return TopicEventResponse("success")
    except Exception as exc:
        print(f"audit: insert failed for {message.type()} (task {data.get('id')}): {exc}")
        return TopicEventResponse("retry")


async def run() -> None:
    async with DaprClient() as client:
        close = await client.subscribe_with_handler(PUBSUB_NAME, TOPIC, handle_event)
        print("audit-worker subscribed to topic 'tasks'")
        try:
            await asyncio.Event().wait()
        finally:
            await close()


if __name__ == "__main__":
    asyncio.run(run())
