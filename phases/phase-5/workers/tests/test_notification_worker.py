from unittest import mock

from notification_worker.logic import insert_notification


def test_insert_notification_inserts():
    cursor = mock.MagicMock()
    cursor.rowcount = 1
    conn = mock.MagicMock()
    conn.__enter__.return_value = conn
    conn.cursor.return_value.__enter__.return_value = cursor

    with mock.patch("notification_worker.logic.get_connection", return_value=conn):
        created = insert_notification("u1", 1, "Task updated", "task.updated")

    assert created is True
    cursor.execute.assert_called_once()
    sql, params = cursor.execute.call_args.args
    assert "ON CONFLICT" in sql
    assert params[0] == "u1"
    assert params[1] == 1


def test_insert_notification_duplicate_is_skipped():
    cursor = mock.MagicMock()
    cursor.rowcount = 0  # ON CONFLICT DO NOTHING matched -> no row inserted
    conn = mock.MagicMock()
    conn.__enter__.return_value = conn
    conn.cursor.return_value.__enter__.return_value = cursor

    with mock.patch("notification_worker.logic.get_connection", return_value=conn):
        created = insert_notification("u1", 1, "Task updated", "task.updated")

    assert created is False
