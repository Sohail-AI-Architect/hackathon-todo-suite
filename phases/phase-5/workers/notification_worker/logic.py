from common.db import get_connection


def insert_notification(user_id: str, task_id: int, message: str, action: str) -> bool:
    """Insert a notification idempotently.

    `ON CONFLICT (task_id, action) DO NOTHING` makes duplicate event delivery
    safe (FR-014). Returns True when a row was inserted, False on duplicate.
    """
    with get_connection() as conn, conn.cursor() as cur:
        cur.execute(
            "INSERT INTO notifications (user_id, task_id, message, action, read, created_at)"
            " VALUES (%s, %s, %s, %s, FALSE, NOW()) ON CONFLICT (task_id, action) DO NOTHING",
            (user_id, task_id, message, action),
        )
        return cur.rowcount > 0
