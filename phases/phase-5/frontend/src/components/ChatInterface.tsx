"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { api, getToken, sendChatMessage, listConversations, getConversation } from "@/lib/api";
import { ChatMessage as ChatMessageType, Conversation } from "@/lib/types";
import { useLang } from "@/lib/LangContext";

const DEFAULT_AI_ERROR =
  "AI service is temporarily unavailable. Please try again in a few seconds.";

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
}

function getSpeechRecognition(): SpeechRecognitionLike | null {
  if (typeof window === "undefined") return null;
  const w = window as any;
  const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
  return SR ? new SR() : null;
}

function speechLanguageFor(lang: string): string {
  return lang === "ur" ? "ur-PK" : "en-US";
}

function getUserIdFromToken(): string | null {
  const token = getToken();
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload.sub || payload.user_id || null;
  } catch {
    return null;
  }
}

function cleanAIContent(content: string): string {
  const trimmed = (content ?? "").trim();
  if (!trimmed || !trimmed.startsWith("{")) return content;
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === "object" && (parsed.ai_available === false || parsed.error)) {
      const msg = typeof parsed.message === "string" ? parsed.message.trim() : "";
      return msg || DEFAULT_AI_ERROR;
    }
  } catch {
    return content;
  }
  return content;
}

interface ChatChip {
  key: string;
  label: string;
  prompt: string;
}

export default function ChatInterface() {
  const { t, lang } = useLang();
  const [userId, setUserId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const voicePrefixRef = useRef("");

  useEffect(() => {
    setUserId(getUserIdFromToken());
  }, []);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);

  function toggleVoiceInput() {
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    if (typeof window === "undefined") return;
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setError(t("chat.voice-unsupported"));
      return;
    }

    let recognition = recognitionRef.current;
    if (!recognition) {
      recognition = new SR() as SpeechRecognitionLike;
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onresult = (event: any) => {
        let transcript = "";
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setInput(voicePrefixRef.current + (transcript ? ` ${transcript.trim()}` : ""));
      };
      recognition.onerror = (event: any) => {
        setListening(false);
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setError(t("chat.voice-denied"));
        } else if (event.error !== "aborted" && event.error !== "no-speech") {
          setError(t("chat.voice-error"));
        }
      };
      recognition.onend = () => {
        setListening(false);
      };
      recognitionRef.current = recognition;
    }

    const activeRecognition = recognition as SpeechRecognitionLike;
    activeRecognition.lang = speechLanguageFor(lang);
    activeRecognition.continuous = true;
    activeRecognition.interimResults = true;
    voicePrefixRef.current = input;
    setListening(true);
    setError("");
    try {
      activeRecognition.start();
    } catch {
      // already started in some browsers; ignore
    }
  }

  const refreshConversations = useCallback(async () => {
    if (!userId) return;
    try {
      const data = await listConversations(userId);
      setConversations(data.conversations ?? []);
    } catch {
      // ignore sidebar refresh errors
    }
  }, [userId]);

  useEffect(() => {
    refreshConversations();
  }, [refreshConversations]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function loadConversation(convId: number) {
    if (!userId) return;
    setActiveConvId(convId);
    setConversationId(convId);
    setLoading(true);
    setError("");
    try {
      const data = await getConversation(userId, convId);
      setMessages(data.messages ?? []);
      setSidebarOpen(false);
    } catch {
      setError(t("chat.error"));
    } finally {
      setLoading(false);
    }
  }

  function startNewChat() {
    setMessages([]);
    setConversationId(null);
    setActiveConvId(null);
    setInput("");
    setError("");
    setSidebarOpen(false);
  }

  async function handleSubmit(e?: React.FormEvent, textOverride?: string) {
    e?.preventDefault();
    const messageText = (textOverride ?? input).trim();
    if (!messageText || loading) return;
    if (!userId) {
      setError("Not authenticated. Please sign in again.");
      return;
    }

    const userMessage: ChatMessageType = { role: "user", content: messageText };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);
    setError("");

    try {
      const data = await sendChatMessage(userId, messageText, conversationId, lang);
      setConversationId(data.conversation_id);
      setActiveConvId(data.conversation_id);
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
      refreshConversations();
    } catch (err: any) {
      setError(err.message || t("chat.error"));
      setMessages((prev) => prev.filter((_, i) => i !== prev.length - 1));
    } finally {
      setLoading(false);
    }
  }

  const chips: ChatChip[] = [
    { key: "add", label: t("chip.add-task"), prompt: "I want to add a new task" },
    { key: "all", label: t("chip.all-tasks"), prompt: "Show all my tasks" },
    { key: "completed", label: t("chip.completed"), prompt: "Show my completed tasks" },
    { key: "incomplete", label: t("chip.incomplete"), prompt: "Show my incomplete tasks" },
    { key: "autodesc", label: t("chip.auto-desc"), prompt: "Add a task with an auto-generated description" },
  ];

  return (
    <div className="flex h-[calc(100vh-4.5rem)] overflow-hidden">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 w-64 shrink-0 border-r border-dark-border/50 bg-dark-card/90 backdrop-blur-xl transition-transform duration-300 md:static md:translate-x-0 md:bg-transparent md:backdrop-blur-none ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-full flex-col pt-20 md:pt-0">
          <div className="p-4">
            <button
              onClick={startNewChat}
              className="w-full rounded-xl bg-gradient-to-r from-neon-purple to-neon-blue px-4 py-2.5 text-sm font-semibold text-white shadow-neon-purple/20 transition-all hover:scale-[1.02] hover:shadow-neon-purple"
            >
              + {t("chat.new")}
            </button>
          </div>

          <div className="px-4 pb-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-dark-muted">
              {t("chat.history")}
            </h3>
          </div>

          <div className="flex-1 overflow-y-auto px-3 pb-4">
            {conversations.length === 0 ? (
              <p className="px-2 py-4 text-sm text-dark-muted">{t("chat.empty")}</p>
            ) : (
              conversations.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => loadConversation(conv.id)}
                  className={`mb-1 w-full rounded-xl px-3 py-2.5 text-left text-sm transition-all ${
                    activeConvId === conv.id
                      ? "bg-neon-purple/20 text-dark-text shadow-neon-purple/10"
                      : "text-dark-muted hover:bg-dark-surface hover:text-dark-text"
                  }`}
                >
                  <div className="truncate font-medium">{conv.title}</div>
                  <div className="mt-0.5 text-xs text-dark-muted/70">
                    {new Date(conv.updated_at).toLocaleString()}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/50 backdrop-blur-sm md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main chat */}
      <div className="relative flex flex-1 flex-col min-w-0">
        <div className="flex items-center gap-3 border-b border-dark-border/50 px-4 py-3 md:px-6">
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-xl p-2 text-dark-muted transition hover:text-dark-text md:hidden"
            aria-label="Toggle sidebar"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div>
            <h1 className="bg-gradient-to-r from-neon-purple to-neon-blue bg-clip-text text-lg font-bold text-transparent">
              {t("chat.title")}
            </h1>
            <p className="text-xs text-dark-muted">{t("chat.subtitle")}</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 md:px-6">
          <div className="mx-auto max-w-3xl space-y-4">
            {messages.length === 0 && !loading && (
              <div className="flex h-full min-h-[40vh] flex-col items-center justify-center text-center">
                <div className="mb-4 text-5xl">🤖</div>
                <h2 className="mb-2 text-xl font-semibold text-dark-text">{t("chat.welcome")}</h2>
                <p className="max-w-md text-sm text-dark-muted">{t("chat.welcome-desc")}</p>
              </div>
            )}

            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                    msg.role === "user"
                      ? "bg-gradient-to-r from-neon-purple/30 to-neon-blue/20 text-dark-text"
                      : "glass text-dark-text"
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap" dir="auto">{cleanAIContent(msg.content)}</p>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="glass rounded-2xl px-4 py-3">
                  <div className="flex gap-1">
                    <div className="h-2 w-2 animate-bounce rounded-full bg-neon-purple" style={{ animationDelay: "0ms" }} />
                    <div className="h-2 w-2 animate-bounce rounded-full bg-neon-purple" style={{ animationDelay: "150ms" }} />
                    <div className="h-2 w-2 animate-bounce rounded-full bg-neon-purple" style={{ animationDelay: "300ms" }} />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {error && (
          <div className="mx-auto mb-2 w-full max-w-3xl rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-2.5 text-sm text-red-400">
            {error}
          </div>
        )}

        <div className="mx-auto w-full max-w-3xl px-4 pb-4 md:px-6">
          <div className="mb-3 flex flex-wrap gap-2">
            {chips.map((chip) => (
              <button
                key={chip.key}
                onClick={() => handleSubmit(undefined, chip.prompt)}
                disabled={loading}
                className="rounded-full border border-neon-purple/30 bg-neon-purple/10 px-3.5 py-1.5 text-xs font-medium text-neon-purple transition-all hover:bg-neon-purple/20 hover:shadow-neon-purple/20 disabled:opacity-50"
              >
                {chip.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="glass flex items-center gap-3 rounded-2xl p-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("chat.placeholder")}
              disabled={loading}
              className="flex-1 bg-transparent text-sm text-dark-text placeholder-dark-muted outline-none"
            />
            <button
              type="button"
              onClick={toggleVoiceInput}
              disabled={loading}
              title={listening ? t("chat.voice-stop") : t("chat.voice-listen")}
              aria-label={listening ? t("chat.voice-stop") : t("chat.voice-listen")}
              className={`relative rounded-xl p-2.5 transition-all disabled:opacity-50 ${
                listening
                  ? "bg-red-500/15 text-red-400 shadow-neon-red/20"
                  : "text-dark-muted hover:bg-dark-surface hover:text-dark-text"
              }`}
            >
              {listening && (
                <>
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-xl bg-red-500/30" />
                  <span className="relative block">
                    <span className="absolute -top-1 right-0 h-2 w-2 animate-pulse rounded-full bg-red-500" />
                    <MicIcon />
                  </span>
                </>
              )}
              {!listening && <MicIcon />}
            </button>
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="rounded-xl bg-gradient-to-r from-neon-purple to-neon-blue px-5 py-2 text-sm font-semibold text-white transition-all hover:scale-[1.02] hover:shadow-neon-purple disabled:opacity-50 disabled:hover:scale-100 disabled:hover:shadow-none"
            >
              {t("chat.send")}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function MicIcon() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 15a3 3 0 0 0 3-3V7a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 19v3" />
    </svg>
  );
}
