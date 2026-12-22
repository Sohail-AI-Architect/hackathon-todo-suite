from typing import Optional

from todo_app.models import Task


class TaskManager:
    def __init__(self) -> None:
        self._tasks: dict[int, Task] = {}
        self._next_id: int = 1

    def add_task(self, title: str, description: Optional[str] = None) -> Task:
        task = Task(title=title, description=description)
        task.id = self._next_id
        self._next_id += 1
        self._tasks[task.id] = task
        return task

    def get_all_tasks(self) -> list[Task]:
        return list(self._tasks.values())

    def get_task(self, task_id: int) -> Optional[Task]:
        return self._tasks.get(task_id)

    def update_task(self, task_id: int, field: str, new_value: str) -> Optional[Task]:
        task = self._tasks.get(task_id)
        if task is None:
            return None
        if field == "title":
            stripped = new_value.strip()
            if not stripped:
                raise ValueError("Title cannot be empty.")
            if len(stripped) > 200:
                raise ValueError("Title must be 200 characters or less.")
            task.title = stripped
        elif field == "description":
            task.description = new_value.strip() if new_value else None
        return task

    def toggle_complete(self, task_id: int) -> Optional[Task]:
        task = self._tasks.get(task_id)
        if task is None:
            return None
        task.completed = not task.completed
        return task

    def delete_task(self, task_id: int) -> bool:
        if task_id in self._tasks:
            del self._tasks[task_id]
            return True
        return False
