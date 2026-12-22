import { Task } from "@/lib/types";

interface TaskSectionProps {
  title: string;
  tasks: Task[];
  children: React.ReactNode;
  count: number;
}

export default function TaskSection({ title, tasks, children, count }: TaskSectionProps) {
  if (tasks.length === 0) return null;

  return (
    <div className="mb-8 animate-fade-in">
      <div className="mb-4 flex items-center gap-3">
        <h2 className="text-lg font-semibold text-dark-text">{title}</h2>
        <span className="glass rounded-full px-3 py-0.5 text-xs text-dark-muted">
          {count}
        </span>
      </div>
      {children}
    </div>
  );
}
