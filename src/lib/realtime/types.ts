import type { ForumMessageApi, GroupEventApi } from "@/lib/api/modules/groups/types";

export type RealtimeAck = {
  ok: boolean;
  message?: string;
};

export type RealtimeUser = {
  id?: string;
  fullName?: string | null;
};

export type TypingEvent = {
  groupId: number;
  isTyping: boolean;
  userId: string;
  user?: RealtimeUser | null;
};

export type GroupArchivedEvent = {
  groupId: number;
  isArchived: boolean;
};

export type GroupDeletedEvent = {
  groupId: number;
};

export type GroupMembershipEvent = {
  groupId: number;
  userId?: string;
};

export type ReactionUpdatedEvent = {
  action?: string;
  reaction?: unknown;
  message?: ForumMessageApi | null;
};

/** `poll:updated`: counts only; members keep their own ticks. */
export type PollUpdatedEvent = {
  groupId?: number;
  messageId?: number;
  pollId?: number;
  totalVoters?: number;
  options?: { id?: number; voteCount?: number }[];
};

/**
 * `event:updated` (answers, edits, cancels). The payload shape isn't in the
 * FE guide, so accept a full `message`, an `event` object, or flat fields.
 * `myResponse` in socket events is always null: keep the local one.
 */
export type EventUpdatedEvent = GroupEventApi & {
  groupId?: number;
  messageId?: number;
  eventId?: number;
  title?: string | null;
  event?: (GroupEventApi & { title?: string | null }) | null;
  message?: ForumMessageApi | null;
};

export type GroupRoomHandlers = {
  onNew: (message: ForumMessageApi) => void;
  onEdited: (message: ForumMessageApi) => void;
  onDeleted: (message: ForumMessageApi) => void;
  onReaction: (payload: ReactionUpdatedEvent) => void;
  onArchived: (payload: GroupArchivedEvent) => void;
  onDeletedGroup: (payload: GroupDeletedEvent) => void;
  onTyping: (payload: TypingEvent) => void;
  onPollUpdated: (payload: PollUpdatedEvent) => void;
  onEventUpdated: (payload: EventUpdatedEvent) => void;
};

export type OpenGroupChat = {
  groupId: number;
  refetch: () => void;
  close: () => void;
  /** Removed from the group, or the join was refused: read-only. */
  lostAccess: (message?: string) => void;
};

export type PersonalRealtimeHandlers = {
  onUserAdded: () => void;
  onUserRemoved: (groupId: number) => void;
};
