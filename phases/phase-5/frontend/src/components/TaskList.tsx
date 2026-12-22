import { Task } from "@/lib/types";
import TaskCard from "./TaskCard";

interface TaskListProps {
  tasks: Task[];
  onUpdated: (task: Task) => void;
  onDeleted: (id: number) => void;
}

export default function TaskList({ tasks, onUpdated, onDeleted }: TaskListProps) {
  if (tasks.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-dark-muted">
        No tasks yet. Create one above!
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {tasks.map((task) => (
        <TaskCard key={task.id} task={task} onUpdated={onUpdated} onDeleted={onDeleted} />
      ))}
    </div>
  );
}
