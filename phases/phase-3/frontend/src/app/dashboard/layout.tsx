"use client";

import { useRequireAuth } from "@/lib/useRequireAuth";
import { useRouter } from "next/navigation";
import { clearToken } from "@/lib/api";
import Header from "@/components/Header";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const signedIn = useRequireAuth();

  if (!signedIn) {
    return null;
  }

  function handleLogout() {
    clearToken();
    router.push("/");
  }

  return (
    <div className="min-h-screen">
      <Header showLogout onLogout={handleLogout} showChat />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
