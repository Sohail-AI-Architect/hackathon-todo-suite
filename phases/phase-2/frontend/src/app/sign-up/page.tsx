"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import AuthForm from "@/components/AuthForm";
import Header from "@/components/Header";
import { api, setToken } from "@/lib/api";
import { useLang } from "@/lib/LangContext";

export default function SignUpPage() {
  const router = useRouter();
  const { t } = useLang();

  async function handleSignUp(data: { email: string; password: string; confirmPassword?: string }) {
    const res = await api.post<{ user: { id: string; email: string; created_at: string }; token: string }>(
      "/api/auth/signup",
      { email: data.email, password: data.password, confirm_password: data.confirmPassword }
    );
    setToken(res.token);
    router.push("/dashboard");
  }

  return (
    <main className="relative flex min-h-screen flex-col bg-dark-bg">
      <Header />
      <div className="flex flex-1 items-center justify-center overflow-hidden px-4">
        <div className="absolute left-1/3 top-1/4 h-64 w-64 rounded-full bg-neon-purple/10 blur-[100px] animate-float" />
        <div className="absolute right-1/4 bottom-1/3 h-80 w-80 rounded-full bg-neon-blue/10 blur-[100px] animate-float-delayed" />

        <div className="relative z-10 w-full max-w-md animate-fade-in-up">
          <div className="mb-8 text-center">
            <h2 className="mt-6 text-3xl font-bold">{t("auth.create")}</h2>
            <p className="mt-2 text-dark-muted">{t("auth.start")}</p>
          </div>
          <div className="glass rounded-2xl p-8">
            <AuthForm mode="sign-up" onSubmit={handleSignUp} />
            <p className="mt-6 text-center text-sm text-dark-muted">
              {t("auth.has-account")}{" "}
              <Link href="/sign-in" className="text-neon-blue hover:underline">
                {t("auth.sign-in-link")}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
