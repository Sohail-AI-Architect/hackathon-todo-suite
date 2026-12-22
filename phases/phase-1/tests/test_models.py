import pytest

from todo_app.models import Task


def test_create_task_with_title_only() -> None:
    task = Task(title="Buy groceries")
    assert task.title == "Buy groceries"
    assert task.description is None
    assert task.completed is False
    assert task.id == 0


def test_create_task_with_description() -> None:
    task = Task(title="Buy groceries", description="Milk, eggs, bread")
    assert task.title == "Buy groceries"
    assert task.description == "Milk, eggs, bread"


def test_create_task_strips_title() -> None:
    task = Task(title="  Buy groceries  ")
    assert task.title == "Buy groceries"


def test_empty_title_raises_error() -> None:
    with pytest.raises(ValueError, match="Title cannot be empty"):
        Task(title="")


def test_whitespace_title_raises_error() -> None:
    with pytest.raises(ValueError, match="Title cannot be empty"):
        Task(title="   ")


def test_title_too_long_raises_error() -> None:
    with pytest.raises(ValueError, match="200 characters"):
        Task(title="a" * 201)


def test_title_200_chars_is_valid() -> None:
    task = Task(title="a" * 200)
    assert len(task.title) == 200


def test_task_default_completed_false() -> None:
    task = Task(title="Test")
    assert task.completed is False
