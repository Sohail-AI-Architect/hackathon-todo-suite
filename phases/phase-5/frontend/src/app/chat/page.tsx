"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isAuthenticated, clearToken } from "@/lib/api";
import Header from "@/components/Header";
import ChatInterface from "@/components/ChatInterface";

export default function ChatPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (!isAuthenticated()) {
      router.push("/sign-in");
    }
  }, [router]);

  function handleLogout() {
    clearToken();
    router.push("/sign-in");
  }

  if (!mounted) return null;

  return (
    <main className="flex min-h-screen flex-col bg-dark-bg">
      <Header showLogout onLogout={handleLogout} showDashboard />
      <div className="flex-1">
        <ChatInterface />
      </div>
    </main>
  );
}
