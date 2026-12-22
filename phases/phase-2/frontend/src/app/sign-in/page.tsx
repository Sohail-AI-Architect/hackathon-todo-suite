"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import AuthForm from "@/components/AuthForm";
import Header from "@/components/Header";
import { api, setToken } from "@/lib/api";
import { useLang } from "@/lib/LangContext";

export default function SignInPage() {
  const router = useRouter();
  const { t } = useLang();

  async function handleSignIn(data: { email: string; password: string }) {
    const res = await api.post<{ user: { id: string; email: string; created_at: string }; token: string }>(
      "/api/auth/signin",
      { email: data.email, password: data.password }
    );
    setToken(res.token);
    router.push("/dashboard");
  }

  return (
    <main className="relative flex min-h-screen flex-col bg-dark-bg">
      <Header />
      <div className="flex flex-1 items-center justify-center overflow-hidden px-4">
        <div className="absolute right-1/3 top-1/4 h-64 w-64 rounded-full bg-neon-pink/10 blur-[100px] animate-float" />
        <div className="absolute left-1/4 bottom-1/3 h-80 w-80 rounded-full bg-neon-purple/10 blur-[100px] animate-float-delayed" />

        <div className="relative z-10 w-full max-w-md animate-fade-in-up">
          <div className="mb-8 text-center">
            <h2 className="mt-6 text-3xl font-bold">{t("auth.welcome")}</h2>
            <p className="mt-2 text-dark-muted">{t("auth.signin-desc")}</p>
          </div>
          <div className="glass rounded-2xl p-8">
            <AuthForm mode="sign-in" onSubmit={handleSignIn} />
            <p className="mt-6 text-center text-sm text-dark-muted">
              {t("auth.no-account")}{" "}
              <Link href="/sign-up" className="text-neon-blue hover:underline">
                {t("auth.sign-up-link")}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
