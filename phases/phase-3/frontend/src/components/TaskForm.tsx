"use client";

import { useState, FormEvent } from "react";
import { api } from "@/lib/api";
import { Task } from "@/lib/types";
import { useLang } from "@/lib/LangContext";

interface TaskFormProps {
  onTaskCreated: (task: Task) => void;
}

export default function TaskForm({ onTaskCreated }: TaskFormProps) {
  const { t } = useLang();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setLoading(true);
    try {
      const task = await api.post<Task>("/api/tasks", {
        title: title.trim(),
        description: description.trim() || undefined,
      });
      onTaskCreated(task);
      setTitle("");
      setDescription("");
    } catch {
      // Error handled by api.ts
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="glass rounded-2xl p-6">
      <h2 className="mb-4 text-lg font-semibold">{t("dashboard.new-task")}</h2>
      <div className="space-y-4">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t("task.title-placeholder")}
          className="w-full rounded-xl border border-dark-border bg-dark-surface/50 px-4 py-2.5 text-dark-text placeholder-dark-muted outline-none transition focus:border-neon-blue/50 focus:shadow-neon-blue/20"
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t("task.desc-placeholder")}
          rows={3}
          className="w-full rounded-xl border border-dark-border bg-dark-surface/50 px-4 py-2.5 text-dark-text placeholder-dark-muted outline-none transition focus:border-neon-blue/50 focus:shadow-neon-blue/20"
        />
        <button
          type="submit"
          disabled={loading || !title.trim()}
          className="rounded-xl bg-neon-blue px-6 py-2.5 font-medium text-black transition-all hover:shadow-neon-blue hover:scale-[1.02] disabled:opacity-50 disabled:hover:scale-100 disabled:hover:shadow-none"
        >
          {loading ? t("dashboard.adding") : t("dashboard.add-task")}
        </button>
      </div>
    </form>
  );
}
