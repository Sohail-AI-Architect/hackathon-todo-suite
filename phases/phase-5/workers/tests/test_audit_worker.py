import json
from unittest import mock

from audit_worker.logic import insert_audit


def test_insert_audit_writes_row():
    cursor = mock.MagicMock()
    conn = mock.MagicMock()
    conn.__enter__.return_value = conn
    conn.cursor.return_value.__enter__.return_value = cursor

    with mock.patch("audit_worker.logic.get_connection", return_value=conn):
        insert_audit("task.created", {"id": 1, "user_id": "u1", "title": "T"})

    cursor.execute.assert_called_once()
    sql, params = cursor.execute.call_args.args
    assert "INSERT INTO audit_events" in sql
    assert params[0] == 1
    assert params[1] == "u1"
    assert params[2] == "task.created"
    assert json.loads(params[3])["title"] == "T"
