# Phase 1 — In-Memory Python Console Todo App

The starting point of the journey: a clean, dependency-free Python CLI that
manages a todo list in memory. It establishes the data model, validation rules
and task operations that every later phase reuses in a web, AI and cloud-native
setting.

## What it does

- Menu-driven console app: add, view, update, toggle complete and delete tasks.
- A typed `Task` model with validation and clear, recoverable error messages.
- An in-memory `TaskManager` (standard library only; data resets when the app exits).
- Fully tested with pytest and linted with ruff.

## Stack

| Layer | Choice |
| --- | --- |
| Language | Python 3.13+ (`.python-version` pins 3.14) |
| Package manager | [uv](https://docs.astral.sh/uv/) |
| Runtime | Standard library only |
| Tests | pytest |
| Lint | ruff |

## Quick start

```bash
cd phases/phase-1
uv sync
uv run todo-app        # or: uv run python main.py
```

Follow the numbered menu (`1`–`6`) to manage tasks; choose `6` to exit.

### Tests and lint

```bash
uv run pytest -q       # 25 tests
uv run ruff check .
```

## Project layout

```text
phases/phase-1/
├── main.py                 # thin entry point -> todo_app.main:main
├── pyproject.toml          # project metadata, pytest/ruff config
├── uv.lock                 # reproducible dependency lock
├── src/todo_app/
│   ├── main.py             # CLI menu loop
│   ├── manager.py          # TaskManager CRUD operations
│   └── models.py           # Task model and validation
├── tests/                  # test_models.py, test_manager.py, test_main.py
├── specs/                  # spec, plan, tasks, contracts and data model
├── history/                # prompt history from spec-driven development
└── .specify/, .opencode/   # spec-kit tooling and agent resources
```

## Learn more

- Design artifacts: [`specs/001-console-todo-app/`](specs/001-console-todo-app/)
- Next step: [`../phase-2/`](../phase-2/) adds a FastAPI backend, a Next.js UI and authentication.
