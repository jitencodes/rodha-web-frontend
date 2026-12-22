"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { ForumPreviewAnswer } from "@/data/discussion-forum";
import { mapForumEvent, mapForumMessage } from "@/lib/api/modules/groups/mapper";
import type { ForumEventViewModel, ForumMessageApi } from "@/lib/api/modules/groups/types";
import { toForumPreviewAnswer } from "@/lib/api/modules/groups/ui";
import { FORUM_ANONYMOUS_NAME } from "@/lib/forum/anonymity";
import { bindGroupChat, emitGroupTyping } from "@/lib/realtime/socket";
import type {
  EventUpdatedEvent,
  PollUpdatedEvent,
  ReactionUpdatedEvent,
  TypingEvent,
} from "@/lib/realtime/types";

const TYPING_IDLE_MS = 2500;
const TYPING_HIDE_MS = 5000;

/** Live poll counts (`poll:updated`). Ticks are not included: keep your own. */
export type PollCountsUpdate = {
  messageId: number;
  totalVoters: number;
  options: { id: number; voteCount: number }[];
};

/**
 * Live event change (`event:updated`): a full event when the payload has
 * one, otherwise only the fields it carried. `myResponse` is never set:
 * socket events always send null, so keep your own answer.
 */
export type EventChange = {
  messageId: number | null;
  eventId: number | null;
  title: string | null;
  event: Omit<ForumEventViewModel, "myResponse"> | null;
  patch: Partial<Pick<ForumEventViewModel, "counts" | "status" | "cancelledAt">> | null;
};

function toPollUpdate(payload: PollUpdatedEvent, groupId: number): PollCountsUpdate | null {
  if (!payload || (typeof payload.groupId === "number" && payload.groupId !== groupId)) return null;
  const messageId = payload.messageId;
  if (typeof messageId !== "number" || !Array.isArray(payload.options)) return null;
  return {
    messageId,
    totalVoters: Math.max(0, Number(payload.totalVoters) || 0),
    options: payload.options
      .filter((option) => typeof option?.id === "number")
      .map((option) => ({ id: option.id as number, voteCount: Math.max(0, Number(option.voteCount) || 0) })),
  };
}

function toEventChange(payload: EventUpdatedEvent, groupId: number): EventChange | null {
  if (!payload || (typeof payload.groupId === "number" && payload.groupId !== groupId)) return null;
  const fromMessage = payload.message && isMessage(payload.message) ? payload.message : null;
  if (fromMessage && typeof fromMessage.groupId === "number" && fromMessage.groupId !== groupId) return null;
  const raw = fromMessage?.event ?? payload.event ?? payload;
  const messageId =
    fromMessage?.id ?? (typeof payload.messageId === "number" ? payload.messageId : null);
  const eventId =
    (typeof raw.id === "number" ? raw.id : null) ??
    (typeof payload.eventId === "number" ? payload.eventId : null);
  const title = (fromMessage?.content ?? payload.event?.title ?? payload.title ?? "").trim() || null;
  const full = mapForumEvent({ ...raw, id: eventId ?? undefined });
  if (full) {
    const { myResponse: _mine, ...event } = full;
    void _mine;
    return { messageId, eventId, title, event, patch: null };
  }
  const patch: EventChange["patch"] = {};
  if (raw.counts) {
    patch.counts = {
      going: Math.max(0, Number(raw.counts.going) || 0),
      maybe: Math.max(0, Number(raw.counts.maybe) || 0),
      notGoing: Math.max(0, Number(raw.counts.notGoing) || 0),
    };
  }
  if (raw.status || raw.cancelledAt) {
    patch.status = raw.status?.toLowerCase() === "cancelled" || raw.cancelledAt ? "cancelled" : "scheduled";
    patch.cancelledAt = raw.cancelledAt ?? null;
  }
  if (messageId == null && eventId == null) return null;
  return { messageId, eventId, title, event: null, patch };
}

type Typer = {
  name: string;
  timeoutId: number;
};

type UseGroupChatRealtimeOptions = {
  groupId: number;
  enabled: boolean;
  /** Typing indicator. */
  typing?: boolean;
  currentUserId?: string | null;
  onNew: (message: ForumPreviewAnswer) => void;
  onEdited: (message: ForumPreviewAnswer) => void;
  onDeleted: (messageId: number) => void;
  onReaction: (message: ForumPreviewAnswer) => void;
  onPollUpdated?: (update: PollCountsUpdate) => void;
  onEventUpdated?: (change: EventChange) => void;
  onArchived: (isArchived: boolean) => void;
  onGroupGone: () => void;
  /** Removed from the group (or join refused): read-only from now on. */
  onAccessLost: (message?: string) => void;
  /** Re-sync after a reconnect (events may have been missed). */
  refetch: () => void;
};

function toChatMessage(raw: ForumMessageApi, groupId: number): ForumPreviewAnswer | null {
  if (typeof raw.groupId === "number" && raw.groupId !== groupId) return null;
  const mapped = mapForumMessage(raw);
  return mapped ? toForumPreviewAnswer(mapped, 0) : null;
}

function isMessage(value: unknown): value is ForumMessageApi {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as ForumMessageApi).id === "number"
  );
}

function typingLabelFrom(names: string[]): string | null {
  if (names.length === 0) return null;
  if (names.length === 1) return `${names[0]} is typing…`;
  if (names.length === 2) return "2 people are typing…";
  return "Several people are typing…";
}

/**
 * Socket.IO room for one group chat (`group_chat` only). Joins on mount, re-joins on
 * reconnect, and removes its listeners on cleanup so they never stack.
 */
export function useGroupChatRealtime({
  groupId,
  enabled,
  typing = true,
  currentUserId = null,
  onNew,
  onEdited,
  onDeleted,
  onReaction,
  onPollUpdated,
  onEventUpdated,
  onArchived,
  onGroupGone,
  onAccessLost,
  refetch,
}: UseGroupChatRealtimeOptions): {
  typingLabel: string | null;
  notifyTyping: () => void;
  stopTyping: () => void;
} {
  const [typingLabel, setTypingLabel] = useState<string | null>(null);
  const typersRef = useRef<Map<string, Typer>>(new Map());
  const typingIdleRef = useRef<number | null>(null);
  const isTypingRef = useRef(false);
  const handlersRef = useRef({
    onNew,
    onEdited,
    onDeleted,
    onReaction,
    onPollUpdated,
    onEventUpdated,
    onArchived,
    onGroupGone,
    onAccessLost,
    refetch,
  });

  useEffect(() => {
    handlersRef.current = {
      onNew,
      onEdited,
      onDeleted,
      onReaction,
      onPollUpdated,
      onEventUpdated,
      onArchived,
      onGroupGone,
      onAccessLost,
      refetch,
    };
  });

  const typingEnabled = enabled && typing;

  const publishTyping = useCallback(() => {
    const names = [...typersRef.current.values()].map((typer) => typer.name);
    setTypingLabel(typingLabelFrom(names));
  }, []);

  const stopTyping = useCallback(() => {
    if (typingIdleRef.current !== null) {
      window.clearTimeout(typingIdleRef.current);
      typingIdleRef.current = null;
    }
    if (!isTypingRef.current) return;
    isTypingRef.current = false;
    emitGroupTyping(groupId, false);
  }, [groupId]);

  const notifyTyping = useCallback(() => {
    if (!typingEnabled) return;
    if (!isTypingRef.current) {
      isTypingRef.current = true;
      emitGroupTyping(groupId, true);
    }
    if (typingIdleRef.current !== null) {
      window.clearTimeout(typingIdleRef.current);
    }
    typingIdleRef.current = window.setTimeout(() => {
      isTypingRef.current = false;
      typingIdleRef.current = null;
      emitGroupTyping(groupId, false);
    }, TYPING_IDLE_MS);
  }, [groupId, typingEnabled]);

  useEffect(() => {
    if (!enabled || !Number.isFinite(groupId) || groupId <= 0) return;

    const typers = typersRef.current;

    const clearTyper = (userId: string) => {
      const existing = typers.get(userId);
      if (!existing) return;
      window.clearTimeout(existing.timeoutId);
      typers.delete(userId);
    };

    const onTyping = (payload: TypingEvent) => {
      if (!typingEnabled || !payload || payload.groupId !== groupId) return;
      const userId = String(payload.userId ?? "");
      if (!userId || userId === currentUserId) return;
      clearTyper(userId);
      if (!payload.isTyping) {
        publishTyping();
        return;
      }
      const timeoutId = window.setTimeout(() => {
        typers.delete(userId);
        publishTyping();
      }, TYPING_HIDE_MS);
      typers.set(userId, {
        name: FORUM_ANONYMOUS_NAME,
        timeoutId,
      });
      publishTyping();
    };

    const unbind = bindGroupChat(
      groupId,
      {
        onNew: (raw) => {
          if (!isMessage(raw)) return;
          const message = toChatMessage(raw, groupId);
          if (!message) return;
          // A new message ends that member's typing state.
          if (message.author.id) {
            clearTyper(message.author.id);
            publishTyping();
          }
          handlersRef.current.onNew(message);
        },
        onEdited: (raw) => {
          if (!isMessage(raw)) return;
          const message = toChatMessage(raw, groupId);
          if (message) handlersRef.current.onEdited(message);
        },
        onDeleted: (raw) => {
          if (!isMessage(raw)) return;
          if (typeof raw.groupId === "number" && raw.groupId !== groupId) return;
          handlersRef.current.onDeleted(raw.id);
        },
        onReaction: (payload: ReactionUpdatedEvent) => {
          const raw = payload?.message;
          if (!isMessage(raw)) return;
          const message = toChatMessage(raw, groupId);
          if (message) handlersRef.current.onReaction(message);
        },
        onArchived: (payload) => {
          if (!payload || payload.groupId !== groupId) return;
          handlersRef.current.onArchived(Boolean(payload.isArchived));
        },
        onDeletedGroup: (payload) => {
          if (!payload || payload.groupId !== groupId) return;
          handlersRef.current.onGroupGone();
        },
        onTyping,
        onPollUpdated: (payload) => {
          const update = toPollUpdate(payload, groupId);
          if (update) handlersRef.current.onPollUpdated?.(update);
        },
        onEventUpdated: (payload) => {
          const change = toEventChange(payload, groupId);
          if (change) handlersRef.current.onEventUpdated?.(change);
        },
      },
      {
        refetch: () => handlersRef.current.refetch(),
        close: () => handlersRef.current.onGroupGone(),
        lostAccess: (message) => handlersRef.current.onAccessLost(message),
      }
    );

    return () => {
      if (typingIdleRef.current !== null) {
        window.clearTimeout(typingIdleRef.current);
        typingIdleRef.current = null;
      }
      if (isTypingRef.current) {
        isTypingRef.current = false;
        emitGroupTyping(groupId, false);
      }
      for (const typer of typers.values()) window.clearTimeout(typer.timeoutId);
      typers.clear();
      setTypingLabel(null);
      unbind();
    };
  }, [currentUserId, enabled, groupId, publishTyping, typingEnabled]);

  return {
    typingLabel: typingEnabled ? typingLabel : null,
    notifyTyping,
    stopTyping,
  };
}
