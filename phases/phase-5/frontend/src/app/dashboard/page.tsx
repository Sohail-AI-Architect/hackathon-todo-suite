"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { Task } from "@/lib/types";
import { useLang } from "@/lib/LangContext";
import { useTaskSync } from "@/lib/ws";
import TaskForm from "@/components/TaskForm";
import TaskCard from "@/components/TaskCard";
import TaskList from "@/components/TaskList";
import TaskSection from "@/components/TaskSection";
import ViewToggle from "@/components/ViewToggle";

type Tab = "all" | "active" | "completed";

function LoadingSkeleton() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-8 animate-fade-in">
      <div className="glass rounded-2xl p-6 mb-8">
        <div className="h-6 w-24 bg-dark-border rounded-lg animate-pulse mb-4" />
        <div className="h-10 w-full bg-dark-border rounded-xl animate-pulse mb-3" />
        <div className="h-20 w-full bg-dark-border rounded-xl animate-pulse mb-3" />
        <div className="h-10 w-24 bg-dark-border rounded-xl animate-pulse" />
      </div>
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="glass rounded-2xl p-5">
            <div className="flex items-center gap-3">
              <div className="h-5 w-5 rounded-lg bg-dark-border animate-pulse" />
              <div className="flex-1"><div className="h-4 w-3/4 bg-dark-border rounded animate-pulse" /></div>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}

export default function DashboardPage() {
  const { t, lang } = useLang();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [tab, setTab] = useState<Tab>("active");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchTasks = useCallback(async () => {
    try {
      const res = await api.get<{ tasks: Task[] }>("/api/tasks");
      setTasks(res.tasks ?? []);
      setError("");
    } catch {
      setError(t("dashboard.error"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  useTaskSync(() => {
    fetchTasks();
  });

  const activeCount = tasks.filter((t) => !t.completed).length;
  const completedCount = tasks.filter((t) => t.completed).length;

  const filteredTasks = tab === "all" ? tasks : tab === "active"
    ? tasks.filter((t) => !t.completed)
    : tasks.filter((t) => t.completed);

  function handleTaskCreated(task: Task) {
    setTasks((prev) => [task, ...prev]);
    setTab("active");
  }

  function handleTaskUpdated(updated: Task) {
    setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  }

  function handleTaskDeleted(id: number) {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }

  if (loading) return <LoadingSkeleton />;

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: "active", label: t("dashboard.active"), count: activeCount },
    { key: "completed", label: t("dashboard.completed"), count: completedCount },
  ];

  return (
    <main className="mx-auto max-w-4xl px-6 py-8 animate-fade-in">
      <div className="mb-8">
        <TaskForm onTaskCreated={handleTaskCreated} />
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">{error}</div>
      )}

      <div className="glass rounded-2xl p-5 mb-8">
        <div className="grid grid-cols-3 gap-4 sm:gap-8 text-center" dir="ltr">
          <div>
            <div className="text-2xl sm:text-3xl font-bold text-neon-blue">{tasks.length}</div>
            <div className="mt-1 text-xs sm:text-sm text-dark-muted">
              {t(tasks.length === 1 ? "dashboard.task" : "dashboard.tasks")}
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold text-neon-green">{activeCount}</div>
            <div className="mt-1 text-xs sm:text-sm text-dark-muted">{t("dashboard.active")}</div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold text-neon-purple">{completedCount}</div>
            <div className="mt-1 text-xs sm:text-sm text-dark-muted">{t("dashboard.completed")}</div>
          </div>
        </div>
      </div>

      <div className="mb-6 flex items-center justify-between">
        <div className="flex gap-2">
          {tabs.map(({ key, label, count }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`rounded-xl px-4 py-1.5 text-xs font-medium transition-all ${
                tab === key
                  ? "bg-neon-blue/20 text-neon-blue shadow-neon-blue/10"
                  : "glass text-dark-muted hover:text-dark-text"
              }`}
            >
              {label} ({count})
            </button>
          ))}
        </div>
        <ViewToggle view={view} onToggle={setView} />
      </div>

      <TaskSection title="" tasks={filteredTasks} count={filteredTasks.length}>
        {view === "grid" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {filteredTasks.map((task) => (
              <TaskCard key={task.id} task={task} onUpdated={handleTaskUpdated} onDeleted={handleTaskDeleted} />
            ))}
          </div>
        ) : (
          <TaskList tasks={filteredTasks} onUpdated={handleTaskUpdated} onDeleted={handleTaskDeleted} />
        )}
      </TaskSection>
    </main>
  );
}
