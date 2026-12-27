import { useEffect, useRef } from "react";
import { getToken } from "./api";
import type { SyncMessage } from "./types";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8080/ws";
const MAX_RETRIES = 5;

/**
 * Opens a WebSocket to the ws-sync service (authenticated with the user's JWT)
 * and invokes `onEvent` for every task lifecycle message received. The callback
 * is kept in a ref so consumers never need to memoize it.
 */
export function useTaskSync(onEvent: (msg: SyncMessage) => void): void {
  const onEventRef = useRef(onEvent);
  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const token = getToken();
    if (!token) return;

    const url = `${WS_URL}?token=${encodeURIComponent(token)}`;
    let ws: WebSocket | null = null;
    let retries = 0;
    let closed = false;

    const connect = () => {
      ws = new WebSocket(url);
      ws.onopen = () => {
        retries = 0;
      };
      ws.onmessage = (event) => {
        try {
          onEventRef.current(JSON.parse(event.data as string) as SyncMessage);
        } catch {
          // ignore malformed sync messages
        }
      };
      ws.onclose = () => {
        if (!closed && retries < MAX_RETRIES) {
          retries += 1;
          setTimeout(connect, 1000 * 2 ** retries);
        }
      };
    };

    connect();
    return () => {
      closed = true;
      ws?.close();
    };
  }, []);
}
