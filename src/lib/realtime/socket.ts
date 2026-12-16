import { io, type Socket } from "socket.io-client";

import { getRealtimeConnection } from "@/lib/api/env";
import { AUTH_LOGGED_IN_COOKIE_NAME } from "@/lib/auth/session-cookie";

import type {
  GroupRoomHandlers,
  OpenGroupChat,
  PersonalRealtimeHandlers,
  RealtimeAck,
} from "./types";

let socket: Socket | null = null;
let currentToken: string | null = null;
let connectPromise: Promise<void> | null = null;
/** Last JWT the socket host rejected — skip reconnect spam for the same token. */
let rejectedToken: string | null = null;
let openChat: OpenGroupChat | null = null;
let roomHandlers: GroupRoomHandlers | null = null;
let personalHandlers: PersonalRealtimeHandlers | null = null;
let boundUrl: string | null = null;

function emitJoin(groupId: number) {
  socket?.emit("group:join", { groupId }, (res?: RealtimeAck) => {
    if (!res || res.ok !== false) return;
    // e.g. "You must be a group member" after a removal: stop live updates.
    if (openChat?.groupId === groupId) openChat.lostAccess(res.message);
  });
}

function detachRoom(target: Socket, handlers: GroupRoomHandlers) {
  target.off("message:new", handlers.onNew);
  target.off("message:edited", handlers.onEdited);
  target.off("message:deleted", handlers.onDeleted);
  target.off("reaction:updated", handlers.onReaction);
  target.off("group:archived", handlers.onArchived);
  target.off("group:deleted", handlers.onDeletedGroup);
  target.off("typing", handlers.onTyping);
  target.off("poll:updated", handlers.onPollUpdated);
  target.off("event:updated", handlers.onEventUpdated);
}

function attachRoom(target: Socket, handlers: GroupRoomHandlers) {
  target.on("message:new", handlers.onNew);
  target.on("message:edited", handlers.onEdited);
  target.on("message:deleted", handlers.onDeleted);
  target.on("group:archived", handlers.onArchived);
  target.on("group:deleted", handlers.onDeletedGroup);
  target.on("reaction:updated", handlers.onReaction);
  target.on("typing", handlers.onTyping);
  target.on("poll:updated", handlers.onPollUpdated);
  target.on("event:updated", handlers.onEventUpdated);
}

function bindLifecycle(target: Socket) {
  target.on("connect", () => {
    rejectedToken = null;
    if (!openChat) return;
    emitJoin(openChat.groupId);
    openChat.refetch();
  });

  target.on("connect_error", (err: Error) => {
    if (process.env.NODE_ENV === "development") {
      console.warn("[realtime] connect_error", err.message);
    }
    if (err.message !== "unauthorized") return;
    // Drop realtime only. Socket handshake auth can fail while REST cookies
    // are still valid (host/JWT mismatch, Node rejecting the same token that
    // HTTP APIs accept). Never clear the website session from WS alone.
    rejectedToken = currentToken;
    disconnectRealtime();
  });

  target.on("group:user_added", () => {
    personalHandlers?.onUserAdded();
  });

  target.on("group:user_removed", (payload: { groupId?: number }) => {
    const groupId = payload?.groupId;
    if (typeof groupId !== "number" || !Number.isFinite(groupId)) return;
    personalHandlers?.onUserRemoved(groupId);
  });
}

function ensureSocket(token: string): Socket | null {
  if (typeof window === "undefined") return null;
  const connection = getRealtimeConnection();
  if (!connection) return null;
  const { url, path, sameOriginProxy } = connection;
  const boundKey = `${url}${path}`;

  // Recreate when the resolved origin/path changes (e.g. after a bad attempt).
  if (socket && boundUrl && boundUrl !== boundKey) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
    boundUrl = null;
  }

  if (!socket) {
    const extraHeaders: Record<string, string> = {};
    // Free ngrok interstitial can block the Engine.IO handshake.
    if (/ngrok/i.test(url)) {
      extraHeaders["ngrok-skip-browser-warning"] = "true";
    }
    socket = io(url, {
      path,
      auth: { token },
      // Same-origin API proxy is HTTP-only (no WS upgrade through Route Handlers).
      transports: sameOriginProxy
        ? ["polling"]
        : ["websocket", "polling"],
      upgrade: !sameOriginProxy,
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: 12,
      reconnectionDelay: 1000,
      extraHeaders,
    });
    boundUrl = boundKey;
    bindLifecycle(socket);
    if (roomHandlers) attachRoom(socket, roomHandlers);
  }

  return socket;
}

function hasLoggedInCookie(): boolean {
  return document.cookie
    .split(";")
    .some((part) => part.trim().startsWith(`${AUTH_LOGGED_IN_COOKIE_NAME}=1`));
}

async function fetchSocketToken(): Promise<string | null> {
  try {
    const res = await fetch("/api/realtime/token", { cache: "no-store" });
    if (!res.ok) return null;
    const body = (await res.json()) as { token?: string };
    const token = body.token?.trim();
    return token || null;
  } catch {
    return null;
  }
}

/** Connect once for the logged-in user. No-ops for guests and when already live. */
export async function connectRealtime(): Promise<void> {
  if (typeof window === "undefined") return;
  if (connectPromise) return connectPromise;

  connectPromise = (async () => {
    if (!hasLoggedInCookie()) {
      disconnectRealtime();
      return;
    }

    const token = await fetchSocketToken();
    if (!token) {
      disconnectRealtime();
      return;
    }
    // Same JWT already refused by the socket host — stay on REST only.
    if (token === rejectedToken) return;

    const client = ensureSocket(token);
    if (!client) return;

    if (currentToken && currentToken !== token) {
      currentToken = token;
      client.auth = { token };
      client.disconnect().connect();
      return;
    }

    currentToken = token;
    client.auth = { token };
    if (!client.connected) client.connect();
  })().finally(() => {
    connectPromise = null;
  });

  return connectPromise;
}

/** Drop the shared connection. Call on logout. */
export function disconnectRealtime(): void {
  currentToken = null;
  boundUrl = null;
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
}

export function setPersonalHandlers(
  handlers: PersonalRealtimeHandlers | null
): void {
  personalHandlers = handlers;
}

export function closeOpenGroupChat(groupId: number): void {
  if (openChat?.groupId !== groupId) return;
  openChat.close();
}

/** `group:user_removed` for the open chat: switch it to read-only. */
export function revokeOpenGroupChat(groupId: number): void {
  if (openChat?.groupId !== groupId) return;
  const chat = openChat;
  openChat = null; // never re-join a room we were removed from
  chat.lostAccess();
}

/**
 * Join the open group_chat room and listen for room events. Realtime is for
 * `group_chat` only; channels and forums stay on REST.
 * Re-joins on reconnect. Cleanup leaves the room and removes listeners.
 */
export function bindGroupChat(
  groupId: number,
  handlers: GroupRoomHandlers,
  session: {
    refetch: () => void;
    close: () => void;
    lostAccess: (message?: string) => void;
  }
): () => void {
  const chat: OpenGroupChat = {
    groupId,
    refetch: session.refetch,
    close: session.close,
    lostAccess: session.lostAccess,
  };
  openChat = chat;

  if (socket && roomHandlers) detachRoom(socket, roomHandlers);
  roomHandlers = handlers;
  if (socket) attachRoom(socket, handlers);
  if (socket?.connected) emitJoin(groupId);

  // Ensure the shared connection is up (RealtimeProvider may not have finished).
  void connectRealtime().then(() => {
    if (openChat !== chat) return;
    if (socket?.connected) emitJoin(groupId);
  });

  return () => {
    emitGroupTyping(groupId, false);
    if (openChat === chat) {
      if (socket?.connected) {
        socket.emit("group:leave", { groupId });
      }
      openChat = null;
    }
    if (roomHandlers === handlers) {
      if (socket) detachRoom(socket, handlers);
      roomHandlers = null;
    }
  };
}

/** Typing is not echoed to the sender. Emit false on idle, send, and leave. */
export function emitGroupTyping(groupId: number, isTyping: boolean): void {
  if (!socket?.connected || !Number.isFinite(groupId)) return;
  socket.emit("typing", { groupId, isTyping });
}

/** Dev / diagnostics — whether the shared socket is live. */
export function isRealtimeConnected(): boolean {
  return Boolean(socket?.connected);
}
