import pytest

from todo_app.manager import TaskManager


@pytest.fixture
def manager() -> TaskManager:
    return TaskManager()


def test_add_task(manager: TaskManager) -> None:
    task = manager.add_task("Buy groceries")
    assert task.id == 1
    assert task.title == "Buy groceries"
    assert task.completed is False


def test_add_task_auto_increments_id(manager: TaskManager) -> None:
    t1 = manager.add_task("First")
    t2 = manager.add_task("Second")
    assert t1.id == 1
    assert t2.id == 2


def test_add_task_with_description(manager: TaskManager) -> None:
    task = manager.add_task("Buy groceries", "Milk, eggs")
    assert task.description == "Milk, eggs"


def test_get_all_tasks_empty(manager: TaskManager) -> None:
    assert manager.get_all_tasks() == []


def test_get_all_tasks(manager: TaskManager) -> None:
    manager.add_task("Task 1")
    manager.add_task("Task 2")
    tasks = manager.get_all_tasks()
    assert len(tasks) == 2


def test_get_task_found(manager: TaskManager) -> None:
    added = manager.add_task("Find me")
    found = manager.get_task(added.id)
    assert found is not None
    assert found.title == "Find me"


def test_get_task_not_found(manager: TaskManager) -> None:
    assert manager.get_task(999) is None


def test_toggle_complete(manager: TaskManager) -> None:
    task = manager.add_task("Toggle me")
    assert task.completed is False
    manager.toggle_complete(task.id)
    assert task.completed is True
    manager.toggle_complete(task.id)
    assert task.completed is False


def test_toggle_complete_not_found(manager: TaskManager) -> None:
    assert manager.toggle_complete(999) is None


def test_update_title(manager: TaskManager) -> None:
    task = manager.add_task("Old title")
    manager.update_task(task.id, "title", "New title")
    assert task.title == "New title"


def test_update_description(manager: TaskManager) -> None:
    task = manager.add_task("Task", "Old desc")
    manager.update_task(task.id, "description", "New desc")
    assert task.description == "New desc"


def test_update_title_empty_raises(manager: TaskManager) -> None:
    task = manager.add_task("Valid title")
    with pytest.raises(ValueError, match="Title cannot be empty"):
        manager.update_task(task.id, "title", "")


def test_update_not_found(manager: TaskManager) -> None:
    assert manager.update_task(999, "title", "New") is None


def test_delete_task(manager: TaskManager) -> None:
    task = manager.add_task("Delete me")
    assert manager.delete_task(task.id) is True
    assert manager.get_task(task.id) is None


def test_delete_task_not_found(manager: TaskManager) -> None:
    assert manager.delete_task(999) is False
