const TASKS_API_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8000";
const AUTH_API_URL = ""; // empty = same origin (Next.js handles /api/auth/*)

import type { ChatMessage, Conversation } from "./types";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("auth_token");
}

export function setToken(token: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem("auth_token", token);
}

export function clearToken(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem("auth_token");
}

export function isAuthenticated(): boolean {
  return !!getToken();
}

function isAuthEndpoint(endpoint: string): boolean {
  return endpoint.startsWith("/api/auth/");
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const baseUrl = isAuthEndpoint(endpoint) ? AUTH_API_URL : TASKS_API_URL;
  const url = `${baseUrl}${endpoint}`;

  const res = await fetch(url, {
    ...options,
    headers,
  });

  if (res.status === 401) {
    clearToken();
    if (typeof window !== "undefined") {
      window.location.href = "/sign-in";
    }
    throw new Error("Unauthorized");
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: { message: "Request failed" } }));
    throw new Error(err.error?.message || `HTTP ${res.status}`);
  }

  return res.json();
}

export const api = {
  get: <T>(endpoint: string) => request<T>(endpoint),
  post: <T>(endpoint: string, body: unknown) =>
    request<T>(endpoint, { method: "POST", body: JSON.stringify(body) }),
  put: <T>(endpoint: string, body: unknown) =>
    request<T>(endpoint, { method: "PUT", body: JSON.stringify(body) }),
  delete: <T>(endpoint: string) =>
    request<T>(endpoint, { method: "DELETE" }),
};

export function sendChatMessage(
  userId: string,
  message: string,
  conversationId: number | null,
  lang = "en"
): Promise<{ reply: string; conversation_id: number }> {
  return api.post<{ reply: string; conversation_id: number }>(`/api/${userId}/chat`, {
    message,
    conversation_id: conversationId,
    lang,
  });
}

export function listConversations(userId: string): Promise<{ conversations: Conversation[] }> {
  return api.get<{ conversations: Conversation[] }>(`/api/${userId}/conversations`);
}

export function getConversation(
  userId: string,
  conversationId: number
): Promise<{ conversation_id: number; title: string; messages: ChatMessage[] }> {
  return api.get<{ conversation_id: number; title: string; messages: ChatMessage[] }>(
    `/api/${userId}/conversations/${conversationId}`
  );
}
