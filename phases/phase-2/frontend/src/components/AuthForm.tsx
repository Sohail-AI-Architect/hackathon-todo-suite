"use client";

import { useState, FormEvent } from "react";
import { useLang } from "@/lib/LangContext";

interface AuthFormProps {
  mode: "sign-in" | "sign-up";
  onSubmit: (data: { email: string; password: string; confirmPassword?: string }) => Promise<void>;
}

interface FormErrors {
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export default function AuthForm({ mode, onSubmit }: AuthFormProps) {
  const { t } = useLang();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  function validate(): boolean {
    const errs: FormErrors = {};
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errs.email = "Please enter a valid email address";
    }
    if (!password || password.length < 8) {
      errs.password = "Password must be at least 8 characters";
    }
    if (mode === "sign-up" && password !== confirmPassword) {
      errs.confirmPassword = "Passwords do not match";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError("");
    if (!validate()) return;
    setLoading(true);
    try {
      await onSubmit({ email, password, confirmPassword: mode === "sign-up" ? confirmPassword : undefined });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-md space-y-5">
      {serverError && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
          {serverError}
        </div>
      )}

      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm font-medium">{t("auth.email")}</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-xl border border-dark-border bg-dark-surface/50 px-4 py-2.5 text-dark-text placeholder-dark-muted outline-none transition focus:border-neon-purple/50 focus:shadow-neon-purple/20"
          placeholder="you@example.com"
        />
        {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email}</p>}
      </div>

      <div>
        <label htmlFor="password" className="mb-1.5 block text-sm font-medium">{t("auth.password")}</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-xl border border-dark-border bg-dark-surface/50 px-4 py-2.5 text-dark-text placeholder-dark-muted outline-none transition focus:border-neon-purple/50 focus:shadow-neon-purple/20"
          placeholder="Min. 8 characters"
        />
        {errors.password && <p className="mt-1 text-xs text-red-400">{errors.password}</p>}
      </div>

      {mode === "sign-up" && (
        <div>
          <label htmlFor="confirmPassword" className="mb-1.5 block text-sm font-medium">{t("auth.confirm")}</label>
          <input
            id="confirmPassword"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full rounded-xl border border-dark-border bg-dark-surface/50 px-4 py-2.5 text-dark-text placeholder-dark-muted outline-none transition focus:border-neon-purple/50 focus:shadow-neon-purple/20"
            placeholder="Repeat your password"
          />
          {errors.confirmPassword && <p className="mt-1 text-xs text-red-400">{errors.confirmPassword}</p>}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-gradient-to-r from-neon-blue to-neon-purple px-4 py-2.5 font-medium text-white transition-all hover:shadow-lg hover:scale-[1.02] disabled:opacity-50 disabled:hover:scale-100 disabled:hover:shadow-none"
      >
        {loading ? t("auth.loading") : mode === "sign-up" ? t("auth.signup-btn") : t("auth.signin-btn")}
      </button>
    </form>
  );
}
