"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { isAuthenticated, clearToken } from "@/lib/api";
import Header from "@/components/Header";
import ChatInterface from "@/components/ChatInterface";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

export default function ChatPage() {
  const router = useRouter();
  const signedIn = useSyncExternalStore<boolean | null>(subscribe, isAuthenticated, () => null);

  useEffect(() => {
    if (signedIn === false) {
      router.push("/sign-in");
    }
  }, [router, signedIn]);

  function handleLogout() {
    clearToken();
    router.push("/sign-in");
  }

  if (!signedIn) return null;

  return (
    <main className="flex min-h-screen flex-col bg-dark-bg">
      <Header showLogout onLogout={handleLogout} showDashboard />
      <div className="flex-1">
        <ChatInterface />
      </div>
    </main>
  );
}
