"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { isAuthenticated } from "@/lib/api";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

export function useRequireAuth() {
  const router = useRouter();
  const signedIn = useSyncExternalStore<boolean | null>(subscribe, isAuthenticated, () => null);

  useEffect(() => {
    if (signedIn === false) router.replace("/sign-in");
  }, [router, signedIn]);

  return signedIn === true;
}
