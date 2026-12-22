"use client";

import { useLang } from "@/lib/LangContext";

interface ViewToggleProps {
  view: "grid" | "list";
  onToggle: (view: "grid" | "list") => void;
}

export default function ViewToggle({ view, onToggle }: ViewToggleProps) {
  const { t } = useLang();

  return (
    <div className="glass flex overflow-hidden rounded-xl">
      <button
        onClick={() => onToggle("grid")}
        className={`px-3 py-1.5 text-xs font-medium transition-all ${
          view === "grid"
            ? "bg-neon-blue/20 text-neon-blue shadow-neon-blue/10"
            : "text-dark-muted hover:text-dark-text"
        }`}
      >
        {t("view.grid")}
      </button>
      <button
        onClick={() => onToggle("list")}
        className={`px-3 py-1.5 text-xs font-medium transition-all ${
          view === "list"
            ? "bg-neon-blue/20 text-neon-blue shadow-neon-blue/10"
            : "text-dark-muted hover:text-dark-text"
        }`}
      >
        {t("view.list")}
      </button>
    </div>
  );
}
