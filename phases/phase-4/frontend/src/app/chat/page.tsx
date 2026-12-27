"use client";

import { useRequireAuth } from "@/lib/useRequireAuth";
import { useRouter } from "next/navigation";
import { clearToken } from "@/lib/api";
import Header from "@/components/Header";
import ChatInterface from "@/components/ChatInterface";

export default function ChatPage() {
  const router = useRouter();
  const signedIn = useRequireAuth();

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
