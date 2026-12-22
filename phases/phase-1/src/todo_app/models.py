from dataclasses import dataclass
from typing import Optional


@dataclass
class Task:
    title: str
    description: Optional[str] = None
    completed: bool = False
    id: int = 0

    def __post_init__(self) -> None:
        self.title = self.title.strip()
        self._validate_title()

    def _validate_title(self) -> None:
        if not self.title:
            raise ValueError("Title cannot be empty.")
        if len(self.title) > 200:
            raise ValueError("Title must be 200 characters or less.")
