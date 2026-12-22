# Quickstart: Console Todo App (Phase I)

## Prerequisites

- Python 3.13+
- UV (package manager)

## Setup

```bash
# Clone repository and navigate to root
cd hackathon-todo-phase1

# Create virtual environment and install dependencies
uv venv
uv sync

# (No external dependencies — standard library only)
# UV is used for environment isolation and tool management
```

## Running the App

```bash
# Run the application (any of these commands work)
uv run todo-app
uv run python main.py
uv run python -m todo_app.main
```

## Usage

```text
=== TODO APP ===
1. Add Task
2. View Tasks
3. Update Task
4. Toggle Complete
5. Delete Task
6. Exit
================
Enter choice (1-6): 1
```

Follow the numbered menu prompts. All operations provide clear success/error
feedback. Type `6` or select Exit to quit.

## Testing

```bash
# Run all tests
uv run pytest

# Run with verbose output
uv run pytest -v
```

## Project Layout

```text
src/
├── main.py         # CLI entry point and menu loop
├── models.py       # Task dataclass with validation
└── manager.py      # TaskManager CRUD operations

tests/
├── test_models.py
├── test_manager.py
└── test_main.py
```

**Note**: All task data is in-memory only — data is lost when the app exits.
This is intentional for Phase I.
