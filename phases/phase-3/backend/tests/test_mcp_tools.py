import json
import pytest
from fastapi.testclient import TestClient
from main import app
from database import engine, run_migrations
from models import SQLModel
from mcp_server import MCP_TOOLS, add_task, list_tasks, complete_task, update_task, delete_task
from sqlmodel import Session

client = TestClient(app)

TEST_USER = "test-mcp-user-1"


@pytest.fixture(scope="module")
def db_session():
    SQLModel.metadata.create_all(engine)
    run_migrations()
    from models import User
    from sqlmodel import select
    with Session(engine) as s:
        if not s.exec(select(User).where(User.id == TEST_USER)).first():
            s.add(User(id=TEST_USER, email=f"{TEST_USER}@test.local", name="Test MCP"))
            s.commit()
    with Session(engine) as s:
        yield s


def _user():
    from models import User
    return User(id=TEST_USER, email=f"{TEST_USER}@test.local", name="Test MCP")


def test_all_five_tools_registered():
    assert set(MCP_TOOLS.keys()) == {
        "add_task", "list_tasks", "complete_task", "delete_task", "update_task",
    }


def test_add_task_with_full_details(db_session):
    from models import User, Task
    existing = db_session.exec(select_all_tasks()).first()
    # ensure clean start
    for t in db_session.exec(select_all_tasks()).all():
        db_session.delete(t)
    db_session.commit()

    result = json.loads(add_task(
        db_session,
        _user(),
        title="Buy groceries",
        description="Milk and bread",
        category="Shopping",
        priority="High",
        due_date="2026-08-05",
        recurrence="Weekly",
        tags=["errand", "home"],
    ))
    assert result["success"] is True
    task = result["task"]
    assert task["title"] == "Buy groceries"
    assert task["category"] == "Shopping"
    assert task["priority"] == "high"
    assert task["recurrence"] == "weekly"
    assert task["due_date"].startswith("2026-08-05")
    assert task["tags"] == ["errand", "home"]

    row = db_session.get(Task, task["id"])
    assert row.category == "Shopping"
    assert row.priority == "high"
    assert row.recurrence == "weekly"
    assert row.due_date is not None


def test_add_task_invalid_priority(db_session):
    result = json.loads(add_task(db_session, _user(), title="Bad", priority="Urgent"))
    assert result["success"] is False
    assert "Priority" in result["error"]


def test_add_task_missing_title(db_session):
    result = json.loads(add_task(db_session, _user(), title=""))
    assert result["success"] is False


def test_list_tasks_filter(db_session):
    result = json.loads(list_tasks(db_session, _user(), completed=True))
    assert result["success"] is True
    assert result["count"] == 0


def test_complete_and_update_and_delete(db_session):
    created = json.loads(add_task(db_session, _user(), title="Temp task"))
    task_id = created["task"]["id"]

    complete = json.loads(complete_task(db_session, _user(), task_id=task_id))
    assert complete["success"] is True
    assert complete["task"]["completed"] is True

    updated = json.loads(update_task(
        db_session, _user(), task_id=task_id,
        title="Temp task v2", priority="Low", tags=["x"],
    ))
    assert updated["success"] is True
    assert updated["task"]["title"] == "Temp task v2"
    assert updated["task"]["priority"] == "low"
    assert updated["task"]["tags"] == ["x"]

    deleted = json.loads(delete_task(db_session, _user(), task_id=task_id))
    assert deleted["success"] is True

    gone = json.loads(complete_task(db_session, _user(), task_id=task_id))
    assert gone["success"] is False


def test_user_isolation(db_session):
    from models import User
    other = User(id="another-user", email="other@test.local", name="Other")
    created = json.loads(add_task(db_session, _user(), title="Private task"))
    task_id = created["task"]["id"]

    # Another user cannot see or modify this task
    result = json.loads(list_tasks(db_session, other))
    assert all(t["id"] != task_id for t in result["tasks"])

    denied = json.loads(complete_task(db_session, other, task_id=task_id))
    assert denied["success"] is False


def select_all_tasks():
    from sqlmodel import select
    from models import Task
    return select(Task)
