---

description: "Task breakdown for Phase I Console Todo App implementation"

---

# Tasks: Console Todo App (Phase I)

**Input**: Design documents from `/specs/001-console-todo-app/`
**Prerequisites**: plan.md (required), spec.md (required), data-model.md, contracts/
**Tests**: Included — test tasks defined in Polish phase per plan.md structure

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2)
- Include exact file paths in descriptions

## Path Conventions

- Single project: `src/`, `tests/` at repository root
- Source modules: `src/models.py`, `src/manager.py`, `src/main.py`
- Test files: `tests/test_models.py`, `tests/test_manager.py`, `tests/test_main.py`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [x] T001 Initialize UV project with pyproject.toml at project root
- [x] T002 [P] Create directory structure: src/ and tests/ with __init__.py files
- [x] T003 [P] Create pytest configuration in pyproject.toml

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core models and manager that MUST be complete before ANY user story implementation

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T004 Create Task dataclass with validation in src/models.py (id, title, description, completed)
- [x] T005 Create TaskManager class with in-memory dict store and auto-incrementing ID in src/manager.py

**Checkpoint**: Foundation ready — user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Add a New Task (Priority: P1) 🎯 MVP

**Goal**: Users can add a new task with a mandatory title and optional description, receiving a unique ID and default incomplete status.

**Independent Test**: Launch the app, select Add Task, enter a title and optional description, verify the task appears in the list with status [ ] and a unique ID.

### Implementation for User Story 1

- [x] T006 [P] [US1] Implement add_task method in TaskManager (src/manager.py) accepting title and optional description, returning new task
- [x] T007 [US1] Implement interactive Add Task prompt in console menu (src/main.py) reading title and description from user input
- [x] T008 [US1] Add title validation (1-200 chars, non-empty, non-whitespace) with error feedback in src/manager.py

**Checkpoint**: At this point, User Story 1 should be fully functional and independently testable

---

## Phase 4: User Story 2 - View All Tasks (Priority: P1) 🎯 MVP

**Goal**: Users can view all tasks in a formatted table showing ID, title, description, and completion status.

**Independent Test**: Add several tasks with different statuses, select View Tasks, confirm all tasks display in a table with ID, title, description, and [ ]/[x] status.

### Implementation for User Story 2

- [x] T009 [P] [US2] Implement get_all_tasks method in TaskManager (src/manager.py) returning all tasks from the store
- [x] T010 [US2] Implement View Tasks display in console menu (src/main.py) rendering a table with ID, Title, Description, Status columns
- [x] T011 [US2] Handle empty task list case with friendly message "No tasks found. Add a task to get started!" in src/main.py

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - Mark Task as Complete/Incomplete (Priority: P2)

**Goal**: Users can toggle the completion status of any task by its unique ID.

**Independent Test**: Add a task, toggle to complete, confirm status changes to [x] in the list, toggle back to incomplete, confirm status changes to [ ].

### Implementation for User Story 3

- [x] T012 [P] [US3] Implement toggle_complete method in TaskManager (src/manager.py) accepting task_id, toggling completed flag
- [x] T013 [US3] Implement Toggle Complete prompt in console menu (src/main.py) reading task_id and calling toggle_complete
- [x] T014 [US3] Handle non-existent task ID with "Task with ID {id} not found." error in src/main.py

**Checkpoint**: At this point, User Stories 1, 2 AND 3 should all work independently

---

## Phase 6: User Story 4 - Update Task Title or Description (Priority: P3)

**Goal**: Users can update the title or description of an existing task by specifying its ID.

**Independent Test**: Add a task, select Update Task, enter the task ID, choose to update title, provide a new title, verify the change in the task list.

### Implementation for User Story 4

- [x] T015 [P] [US4] Implement update_task method in TaskManager (src/manager.py) accepting task_id, field, and new_value
- [x] T016 [US4] Implement Update Task prompt in console menu (src/main.py) asking for task ID, field selection, and new value
- [x] T017 [US4] Handle non-existent task ID and title validation errors during update in src/main.py

**Checkpoint**: At this point, User Stories 1-4 should all work independently

---

## Phase 7: User Story 5 - Delete a Task (Priority: P3)

**Goal**: Users can delete a task permanently by its unique ID.

**Independent Test**: Add a task, select Delete Task, enter the task ID, confirm the task no longer appears in the task list.

### Implementation for User Story 5

- [x] T018 [P] [US5] Implement delete_task method in TaskManager (src/manager.py) accepting task_id, removing from store
- [x] T019 [US5] Implement Delete Task prompt in console menu (src/main.py) reading task_id and calling delete_task
- [x] T020 [US5] Handle non-existent task ID with "Task with ID {id} not found." error in src/main.py

**Checkpoint**: All user stories should now be independently functional

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Error handling hardening, tests, and final quality pass

- [x] T021 [P] Add input validation helpers in src/main.py for menu choice range checking, numeric ID parsing, and re-prompt on empty input
- [x] T022 [P] Write unit tests for Task model validation in tests/test_models.py
- [x] T023 [P] Write unit tests for TaskManager CRUD operations in tests/test_manager.py
- [x] T024 Write integration tests for full CLI menu flow in tests/test_main.py
- [x] T025 Run ruff check against src/ and tests/ — fix all linting issues
- [x] T026 Run full pytest suite — verify all tests pass

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion — BLOCKS all user stories
- **User Stories (Phase 3-7)**: All depend on Foundational phase completion
  - Phases 3-4 are P1 and form the MVP
  - Phase 5 (P2) extends MVP
  - Phases 6-7 (P3) complete the feature set
- **Polish (Phase 8)**: Depends on all desired user stories being complete

### User Story Dependencies

- **US-01 Add Task (P1)**: No dependencies on other stories — can start immediately after Foundation
- **US-02 View Tasks (P1)**: No dependencies on other stories — view logic is independent
- **US-03 Toggle Complete (P2)**: Depends on US-01 (needs a task to toggle)
- **US-04 Update Task (P3)**: Depends on US-01 (needs a task to update)
- **US-05 Delete Task (P3)**: Depends on US-01 (needs a task to delete)

### Within Each User Story

- Core implementation before display/prompt integration
- Manager method (src/manager.py) before menu option (src/main.py)
- Error handling wired in during implementation
- Story complete before moving to next priority

### Parallel Opportunities

- T002 and T003 in Setup can run in parallel (different files)
- T004 and T005 in Foundational must be sequential (manager depends on model)
- All tasks marked [P] within a user story can run in parallel
- US-01 and US-02 implementation can run in parallel (different files, no overlapping dependencies)

---

## Parallel Example: User Story 1

```bash
# Launch all tasks for User Story 1 together:
Task: "Implement add_task method in TaskManager (src/manager.py)"
Task: "Add title validation with error feedback in src/manager.py"

# Then sequential:
Task: "Implement interactive Add Task prompt in src/main.py"
```

---

## Implementation Strategy

### MVP First (User Story 1 + 2 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL — blocks all stories)
3. Complete Phase 3: User Story 1 (Add Task)
4. Complete Phase 4: User Story 2 (View Tasks)
5. **STOP and VALIDATE**: Test User Story 1 + 2 independently — Core MVP ready
6. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add US-01 + US-02 → Test independently → Deploy/Demo (MVP!)
3. Add US-03 Toggle Complete → Test independently → Deploy/Demo
4. Add US-04 Update Task → Test independently → Deploy/Demo
5. Add US-05 Delete Task → Test independently → Deploy/Demo
6. Each story adds value without breaking previous stories

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story is independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
