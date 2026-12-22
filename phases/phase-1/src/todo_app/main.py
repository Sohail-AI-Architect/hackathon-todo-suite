from todo_app.manager import TaskManager


def display_menu() -> None:
    print()
    print("=== TODO APP ===")
    print("1. Add Task")
    print("2. View Tasks")
    print("3. Update Task")
    print("4. Toggle Complete")
    print("5. Delete Task")
    print("6. Exit")
    print("================")


def add_task_interactive(manager: TaskManager) -> None:
    title = input("Title: ").strip()
    description = input("Description (optional): ").strip()
    try:
        task = manager.add_task(title, description or None)
        print(f"Task #{task.id} added: {task.title}")
    except ValueError as e:
        print(f"Error: {e}")


def view_tasks(manager: TaskManager) -> None:
    tasks = manager.get_all_tasks()
    if not tasks:
        print("No tasks found. Add a task to get started!")
        return
    print()
    print(f"{'ID':<4} {'Title':<20} {'Description':<20} {'Status'}")
    print("-" * 60)
    for task in tasks:
        status = "[x]" if task.completed else "[ ]"
        desc = (task.description or "")[:20]
        print(f"{task.id:<4} {task.title:<20} {desc:<20} {status}")


def update_task_interactive(manager: TaskManager) -> None:
    try:
        task_id = int(input("Task ID to update: "))
    except ValueError:
        print("Error: Invalid ID. Please enter a number.")
        return
    task = manager.get_task(task_id)
    if task is None:
        print(f"Error: Task with ID {task_id} not found.")
        return
    print("1. Update title")
    print("2. Update description")
    choice = input("Select field (1-2): ").strip()
    if choice == "1":
        new_title = input("New title: ").strip()
        try:
            manager.update_task(task_id, "title", new_title)
            print(f"Task #{task_id} updated.")
        except ValueError as e:
            print(f"Error: {e}")
    elif choice == "2":
        new_desc = input("New description: ").strip()
        manager.update_task(task_id, "description", new_desc)
        print(f"Task #{task_id} updated.")
    else:
        print("Error: Invalid choice.")


def toggle_complete_interactive(manager: TaskManager) -> None:
    try:
        task_id = int(input("Task ID to toggle: "))
    except ValueError:
        print("Error: Invalid ID. Please enter a number.")
        return
    task = manager.toggle_complete(task_id)
    if task is None:
        print(f"Error: Task with ID {task_id} not found.")
        return
    status = "complete" if task.completed else "incomplete"
    print(f"Task #{task_id} marked as {status}.")


def delete_task_interactive(manager: TaskManager) -> None:
    try:
        task_id = int(input("Task ID to delete: "))
    except ValueError:
        print("Error: Invalid ID. Please enter a number.")
        return
    if manager.delete_task(task_id):
        print(f"Task #{task_id} deleted.")
    else:
        print(f"Error: Task with ID {task_id} not found.")


def main() -> None:
    manager = TaskManager()
    while True:
        display_menu()
        choice = input("Enter choice (1-6): ").strip()
        if choice == "1":
            add_task_interactive(manager)
        elif choice == "2":
            view_tasks(manager)
        elif choice == "3":
            update_task_interactive(manager)
        elif choice == "4":
            toggle_complete_interactive(manager)
        elif choice == "5":
            delete_task_interactive(manager)
        elif choice == "6":
            print("Goodbye!")
            break
        else:
            print("Error: Invalid choice. Select 1-6.")


if __name__ == "__main__":
    main()
