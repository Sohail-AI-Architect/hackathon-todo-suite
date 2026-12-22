"use client";

import Link from "next/link";
import { useLang } from "@/lib/LangContext";

export default function HeroSection() {
  const { t } = useLang();

  return (
    <section className="relative flex min-h-[90vh] items-center justify-center overflow-hidden px-4">
      <div className="absolute left-1/4 top-1/4 h-72 w-72 rounded-full bg-neon-purple/10 blur-[120px] animate-pulse-glow" />
      <div className="absolute right-1/4 top-1/3 h-96 w-96 rounded-full bg-neon-blue/10 blur-[120px] animate-pulse-glow" />
      <div className="absolute bottom-1/4 left-1/3 h-64 w-64 rounded-full bg-neon-pink/10 blur-[100px] animate-float" />

      <div className="relative z-10 mx-auto max-w-4xl text-center">
        <div className="glass inline-block rounded-full px-4 py-1.5 text-xs font-medium text-neon-purple mb-8 animate-fade-in">
          {t("hero.badge")}
        </div>

        <h1 className="bg-gradient-to-r from-neon-blue via-neon-purple to-neon-pink bg-clip-text text-5xl font-extrabold leading-tight text-transparent sm:text-7xl animate-fade-in-up">
          {t("app.tagline")}
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-lg text-dark-muted animate-fade-in-up animate-delay-100">
          {t("app.subtitle")}
        </p>

        <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row animate-fade-in-up animate-delay-200">
          <Link
            href="/sign-up"
            className="group relative rounded-xl bg-neon-blue px-8 py-3.5 font-semibold text-black transition-all hover:shadow-neon-blue hover:scale-105"
          >
            <span className="relative z-10">{t("cta.get-started")}</span>
          </Link>
          <Link
            href="/sign-in"
            className="glass group rounded-xl px-8 py-3.5 font-semibold text-dark-text transition-all hover:border-neon-purple/50 hover:shadow-neon-purple/20 hover:scale-105"
          >
            {t("cta.sign-in")}
          </Link>
        </div>

        <div className="mt-16 grid grid-cols-3 gap-4 sm:gap-8 animate-fade-in-up animate-delay-500">
          <div className="glass rounded-xl p-4 sm:p-6 text-center">
            <div className="text-2xl sm:text-3xl font-bold text-neon-blue">10K+</div>
            <div className="mt-1 text-xs sm:text-sm text-dark-muted">{t("stats.users")}</div>
          </div>
          <div className="glass rounded-xl p-4 sm:p-6 text-center">
            <div className="text-2xl sm:text-3xl font-bold text-neon-purple">50K+</div>
            <div className="mt-1 text-xs sm:text-sm text-dark-muted">{t("stats.tasks")}</div>
          </div>
          <div className="glass rounded-xl p-4 sm:p-6 text-center">
            <div className="text-2xl sm:text-3xl font-bold text-neon-pink">99.9%</div>
            <div className="mt-1 text-xs sm:text-sm text-dark-muted">{t("stats.uptime")}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
