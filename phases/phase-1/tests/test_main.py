from todo_app.manager import TaskManager
from todo_app.models import Task


def test_task_dataclass_repr() -> None:
    task = Task(title="Test")
    assert repr(task) is not None


def test_manager_integration() -> None:
    manager = TaskManager()
    task = manager.add_task("Integration test", "Testing")
    assert task.id == 1
    assert task.title == "Integration test"
    assert task.description == "Testing"
    tasks = manager.get_all_tasks()
    assert len(tasks) == 1
    manager.toggle_complete(1)
    assert task.completed is True
    manager.update_task(1, "title", "Updated")
    assert task.title == "Updated"
    manager.delete_task(1)
    assert manager.get_all_tasks() == []
