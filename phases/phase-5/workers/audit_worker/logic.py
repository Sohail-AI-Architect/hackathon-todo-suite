import json

from common.db import get_connection


def insert_audit(action: str, payload: dict) -> None:
    with get_connection() as conn, conn.cursor() as cur:
        cur.execute(
            "INSERT INTO audit_events (task_id, user_id, action, payload, created_at)"
            " VALUES (%s, %s, %s, %s, NOW())",
            (payload.get("id"), payload.get("user_id"), action, json.dumps(payload)),
        )
