"use client";

import { useState } from "react";
import { Task } from "@/lib/types";
import { api } from "@/lib/api";
import { useLang } from "@/lib/LangContext";

interface TaskCardProps {
  task: Task;
  onUpdated: (task: Task) => void;
  onDeleted: (id: number) => void;
}

export default function TaskCard({ task, onUpdated, onDeleted }: TaskCardProps) {
  const { t } = useLang();
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(task.title);
  const [editDescription, setEditDescription] = useState(task.description || "");

  async function toggleComplete() {
    const updated = await api.put<Task>(`/api/tasks/${task.id}`, { completed: !task.completed });
    onUpdated(updated);
  }

  async function saveEdit() {
    if (!editTitle.trim()) return;
    const updated = await api.put<Task>(`/api/tasks/${task.id}`, {
      title: editTitle.trim(),
      description: editDescription.trim() || null,
    });
    onUpdated(updated);
    setEditing(false);
  }

  async function deleteTask() {
    if (!window.confirm(t("task.delete-confirm"))) return;
    await api.delete(`/api/tasks/${task.id}`);
    onDeleted(task.id);
  }

  if (editing) {
    return (
      <div className="glass rounded-2xl border-neon-purple/20 p-5 animate-slide-up">
        <input
          type="text"
          value={editTitle}
          onChange={(e) => setEditTitle(e.target.value)}
          className="mb-2 w-full rounded-xl border border-dark-border bg-dark-surface/50 px-3 py-2 text-sm text-dark-text outline-none transition focus:border-neon-purple/50 focus:shadow-neon-purple/20"
        />
        <textarea
          value={editDescription}
          onChange={(e) => setEditDescription(e.target.value)}
          rows={2}
          className="mb-3 w-full rounded-xl border border-dark-border bg-dark-surface/50 px-3 py-2 text-sm text-dark-text outline-none transition focus:border-neon-purple/50"
        />
        <div className="flex gap-2">
          <button onClick={saveEdit} className="rounded-xl bg-neon-green/20 px-4 py-1.5 text-xs font-medium text-neon-green transition hover:bg-neon-green/30">
            {t("task.save")}
          </button>
          <button onClick={() => setEditing(false)} className="rounded-xl bg-dark-surface px-4 py-1.5 text-xs text-dark-muted transition hover:text-dark-text">
            {t("task.cancel")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`group glass rounded-2xl p-5 transition-all duration-200 hover:shadow-lg animate-slide-up ${
      task.completed ? "border-green-500/10" : ""
    }`}>
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3">
          <button
            onClick={toggleComplete}
            className={`mt-0.5 h-5 w-5 flex-shrink-0 rounded-lg border-2 transition-all duration-200 ${
              task.completed
                ? "border-neon-green bg-neon-green shadow-neon-green/30"
                : "border-dark-muted hover:border-neon-blue hover:shadow-neon-blue/20"
            }`}
          >
            {task.completed && (
              <svg className="h-full w-full p-0.5 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            )}
          </button>
          <div>
            <h3 className={`text-sm font-medium ${task.completed ? "text-dark-muted line-through" : ""}`}>
              {task.title}
            </h3>
            {task.description && <p className="mt-0.5 text-xs text-dark-muted">{task.description}</p>}
          </div>
        </div>
        <div className="flex gap-1 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <button
            onClick={() => { setEditing(true); setEditTitle(task.title); setEditDescription(task.description || ""); }}
            className="rounded-lg p-1.5 text-dark-muted transition-all hover:bg-dark-surface hover:text-neon-blue"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
          <button onClick={deleteTask} className="rounded-lg p-1.5 text-dark-muted transition-all hover:bg-dark-surface hover:text-red-400">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
