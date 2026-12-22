# CLI Interface Contracts: Console Todo App (Phase I)

## Menu Structure

```text
=== TODO APP ===
1. Add Task
2. View Tasks
3. Update Task
4. Toggle Complete
5. Delete Task
6. Exit
================
Enter choice (1-6):
```

## Operation Contracts

### 1. Add Task

```text
Input:
  title: str          (1-200 chars, required, stripped)
  description: str    (optional, may be empty)

Output (success):
  "Task #{id} added: {title}"

Output (error):
  "Error: Title cannot be empty."
  "Error: Title must be 200 characters or less."

State change: New Task created in store with id = next_id, completed = False
```

### 2. View Tasks

```text
Input: (none — direct menu selection)

Output (tasks exist):
  ID  | Title              | Description    | Status
  ----+--------------------+----------------+--------
   1  | Buy groceries      | Milk, eggs     | [ ]
   3  | Pay bills          |                | [x]

Output (no tasks):
  "No tasks found. Add a task to get started!"

State change: None (read-only)
```

### 3. Update Task

```text
Input:
  task_id: int         (must exist in store)
  field: "title" | "description"
  new_value: str       (validated per field rules)

Output (success):
  "Task #{id} updated."

Output (error):
  "Error: Task with ID {id} not found."
  "Error: Title cannot be empty."
  "Error: Title must be 200 characters or less."

State change: Task.title or Task.description updated
```

### 4. Toggle Complete

```text
Input:
  task_id: int         (must exist in store)

Output (success):
  "Task #{id} marked as complete."
  "Task #{id} marked as incomplete."

Output (error):
  "Error: Task with ID {id} not found."

State change: Task.completed = not Task.completed
```

### 5. Delete Task

```text
Input:
  task_id: int         (must exist in store)

Output (success):
  "Task #{id} deleted."

Output (error):
  "Error: Task with ID {id} not found."

State change: Task removed from store (permanent for this session)
```

### 6. Exit

```text
Input: (none — direct menu selection)

Output:
  "Goodbye!"

State change: Loop breaks, process exits
```

## Error Handling Rules

- Non-numeric input for task IDs: "Error: Invalid ID. Please enter a number."
- Menu choice out of range (1-6): "Error: Invalid choice. Select 1-6."
- Empty input on title/description: re-prompt with guidance message
- Any exception: caught by outer handler, logged if applicable, menu resumes
