"use client";

import Link from "next/link";
import { useTheme } from "@/lib/ThemeContext";
import { useLang } from "@/lib/LangContext";

interface HeaderProps {
  showLogout?: boolean;
  onLogout?: () => void;
  showDashboard?: boolean;
  showChat?: boolean;
}

export default function Header({ showLogout, onLogout, showDashboard, showChat }: HeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const { lang, setLang, t } = useLang();

  return (
    <header className="relative z-20 border-b border-dark-border/50 glass">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
        <Link href="/">
          <h1 className="bg-gradient-to-r from-neon-blue to-neon-purple bg-clip-text text-xl font-bold text-transparent">
            {t("app.name")}
          </h1>
        </Link>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setLang(lang === "en" ? "ur" : "en")}
            className="glass rounded-xl px-3 py-1.5 text-xs font-medium text-dark-muted transition-all hover:border-neon-blue/30 hover:text-dark-text"
            title={lang === "en" ? "Switch to Urdu" : "انگریزی میں تبدیل کریں"}
          >
            {lang === "en" ? "UR" : "EN"}
          </button>

          <button
            onClick={toggleTheme}
            className="glass rounded-xl p-2 text-dark-muted transition-all hover:border-neon-blue/30 hover:text-dark-text"
            title={theme === "dark" ? t("theme.light") : t("theme.dark")}
          >
            {theme === "dark" ? (
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            ) : (
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
            )}
          </button>

          {showChat && (
            <Link
              href="/chat"
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-neon-purple/20 to-neon-blue/20 px-4 py-1.5 text-xs font-medium text-neon-purple transition-all hover:border-neon-purple/40 hover:shadow-neon-purple/20"
              title={t("chat.title")}
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              {t("chat.title")}
            </Link>
          )}

          {showDashboard && (
            <Link
              href="/dashboard"
              className="glass rounded-xl px-4 py-1.5 text-xs font-medium text-dark-muted transition-all hover:border-neon-purple/30 hover:text-dark-text"
            >
              {t("chat.dashboard")}
            </Link>
          )}

          {showLogout && onLogout && (
            <button
              onClick={onLogout}
              className="glass rounded-xl px-4 py-1.5 text-xs font-medium text-dark-muted transition-all hover:border-neon-pink/30 hover:text-red-400"
            >
              {t("dashboard.logout")}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
