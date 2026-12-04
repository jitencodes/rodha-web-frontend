"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  Flag,
  ArrowDown,
  ArrowLeft,
  CalendarDays,
  GraduationCap,
  Info,
  ShieldCheck,
  UserRound,
  UserX,
  Loader2,
  Megaphone,
  Pencil,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { ForumAttachments } from "@/components/sections/discussion-forum/ForumAttachments";
import { ForumAvatar } from "@/components/sections/discussion-forum/ForumAvatar";
import { ForumChatComposer } from "@/components/sections/discussion-forum/ForumChatComposer";
import { ForumGroupIcon } from "@/components/sections/discussion-forum/ForumGroupIcon";
import { ForumEventCard } from "@/components/sections/discussion-forum/ForumEventCard";
import { ForumPollCard } from "@/components/sections/discussion-forum/ForumPollCard";
import {
  ForumReportDialog,
  useReportedMessages,
} from "@/components/sections/discussion-forum/ForumReportDialog";
import { ForumSpaceMembers } from "@/components/sections/discussion-forum/ForumSpaceMembers";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import type { ForumPreviewAnswer } from "@/data/discussion-forum";
import { useGroupChatRealtime } from "@/hooks/useGroupChatRealtime";
import { useNow } from "@/hooks/useNow";
import type {
  ForumEventResponse,
  GroupSpaceDetailViewModel,
  GroupUpcomingEventViewModel,
} from "@/lib/api/modules/groups/types";
import { fetchAuthed } from "@/lib/auth/session-expired";
import {
  FORUM_ROLE_BADGE_CLASS,
  FORUM_ROLE_LABEL,
  canEditForumMessage,
  formatForumClock,
  formatForumCount,
  formatForumCountLabel,
  formatForumDayLabel,
  forumDayKey,
  forumRoleOf,
} from "@/lib/forum/format";
import { eventClosesAt, eventDateTile, formatEventWhen } from "@/lib/forum/events";
import { forumSpaceListPath, type ForumSpaceKind } from "@/lib/forum/paths";
import {
  addUpcomingEvent,
  applyEventChange,
  applyEventChangeToUpcoming,
  applyPollCounts,
  keepMyAnswers,
  optimisticRespond,
  optimisticVote,
} from "@/lib/forum/poll-event-state";
import { toForumDisplayHtml } from "@/lib/forum/display";
import { hasForumMath } from "@/lib/forum/math";
import { looksLikeHtml } from "@/lib/forum/sanitize";
import { cn } from "@/lib/utils";

type ForumSpaceChatProps = {
  space: GroupSpaceDetailViewModel;
  kind: ForumSpaceKind;
  /** Newest page, oldest first. */
  initialMessages: ForumPreviewAnswer[];
  initialTotalPages: number;
  pageSize: number;
  currentUserId: string | null;
};

type ApiResult<T> = { ok?: boolean; error?: string; data?: T } | null;
type MessagePage = ApiResult<ForumPreviewAnswer[]> & { totalPages?: number; page?: number };

/** Messages from one author closer than this are drawn as one run. */
const RUN_GAP_MS = 5 * 60 * 1000;
const NEAR_BOTTOM_PX = 120;
const LOAD_OLDER_AT_PX = 160;
const READ_DEBOUNCE_MS = 3000;

function subscribeNoop(): () => void {
  return () => {};
}

function timeOf(message: ForumPreviewAnswer): number {
  const ms = Date.parse(message.createdAt);
  return Number.isFinite(ms) ? ms : 0;
}

function byTime(a: ForumPreviewAnswer, b: ForumPreviewAnswer): number {
  return timeOf(a) - timeOf(b) || a.id - b.id;
}

/** Merge by id (incoming wins), keep chronological order. */
function mergeMessages(
  current: ForumPreviewAnswer[],
  incoming: ForumPreviewAnswer[]
): ForumPreviewAnswer[] {
  if (!incoming.length) return current;
  const map = new Map(current.map((message) => [message.id, message]));
  for (const message of incoming) map.set(message.id, message);
  return [...map.values()].sort(byTime);
}

/** Plain text for the edit box (older web messages were Quill HTML). */
function toEditableText(content: string): string {
  if (!looksLikeHtml(content)) return content;
  return content
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6])>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&amp;/gi, "&")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const URL_PATTERN = /(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])/g;

/** Message text: sanitized HTML for rich posts, otherwise linkified plain text. */
function MessageBody({ content, className }: { content: string; className?: string }) {
  if (!content.trim()) return null;

  // HTML posts, and plain text holding LaTeX, go through the sanitize + math pipeline.
  if (looksLikeHtml(content) || hasForumMath(content)) {
    return (
      <div
        className={cn(
          "forum-answer-prose break-words [&_a]:text-orange-600 [&_a]:underline [&_p:last-child]:mb-0 [&_p]:mb-1.5",
          className
        )}
        dangerouslySetInnerHTML={{ __html: toForumDisplayHtml(content) }}
      />
    );
  }

  const parts = content.split(URL_PATTERN);
  return (
    <p className={cn("whitespace-pre-wrap break-words", className)}>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <a
            key={index}
            href={part}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="text-orange-600 underline underline-offset-2 hover:text-orange-700"
          >
            {part}
          </a>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        )
      )}
    </p>
  );
}

function RoleBadge({ userType }: { userType: string | null | undefined }) {
  const role = forumRoleOf(userType);
  if (role === "student" || role === "member") return null;
  return (
    <span
      className={cn(
        "rounded-[4px] px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide",
        FORUM_ROLE_BADGE_CLASS[role]
      )}
    >
      {FORUM_ROLE_LABEL[role]}
    </span>
  );
}

const createdDateFormat = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  // Fixed zone so server and client render the same date.
  timeZone: "Asia/Kolkata",
});

function formatCreatedDate(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : createdDateFormat.format(date);
}

/** Icon + label + value rows: creator and created date. */
function SpaceDetails({ space }: { space: GroupSpaceDetailViewModel }) {
  const counts = { admin: 0, mentor: 0, student: 0 };
  for (const member of space.members) {
    const role = forumRoleOf(member.role);
    if (role === "admin" || role === "mentor") counts[role] += 1;
    else counts.student += 1;
  }
  const createdAt = formatCreatedDate(space.createdAt);
  const rows: { icon: typeof Users; label: string; value: string }[] = [
    ...(space.createdBy
      ? [{ icon: UserRound, label: "Created by", value: space.createdBy.fullName }]
      : []),
    ...(createdAt ? [{ icon: CalendarDays, label: "Created on", value: createdAt }] : []),
    // { icon: ShieldCheck, label: "Admins", value: formatForumCount(counts.admin) },
    // { icon: GraduationCap, label: "Mentors", value: formatForumCount(counts.mentor) },
    // { icon: Users, label: "Students", value: formatForumCount(counts.student) },
  ];

  return (
    <dl className="">
      {rows.map(({ icon: Icon, label, value }) => (
        <div key={label} className="flex items-center gap-1.5 px-3 py-1">
            <Icon className="size-3.5" aria-hidden />
          <dt className="text-caption text-neutral-600">{label}</dt>
          <dd className="ml-auto min-w-0 truncate text-right text-body-sm font-semibold text-neutral-900">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

const reactionButton =
  "inline-flex h-6 items-center gap-1 rounded-full border px-2 text-[11px] font-medium tabular-nums transition-colors disabled:opacity-50";

/**
 * Study group chat / channel feed (light forum theme):
 * - study groups: chat bubbles (own on the right), typing indicator, composer
 * - channels: announcement cards, read-only for members
 * Both: realtime updates, older pages on scroll, reactions, edit/delete own,
 * members + group info panel (side column on xl, drawer below).
 */
export function ForumSpaceChat({
  space,
  kind,
  initialMessages,
  initialTotalPages,
  pageSize,
  currentUserId,
}: ForumSpaceChatProps) {
  const router = useRouter();
  const isChannel = kind === "channel";
  const listPath = forumSpaceListPath(kind);
  const hydrated = useSyncExternalStore(subscribeNoop, () => true, () => false);

  const [messages, setMessages] = useState<ForumPreviewAnswer[]>(() =>
    [...initialMessages].sort(byTime)
  );
  const [oldestPage, setOldestPage] = useState(1);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [archived, setArchived] = useState(space.isArchived);
  /** Removed from the group while it was open (`group:user_removed`). */
  const [removed, setRemoved] = useState(false);
  const [unseen, setUnseen] = useState(0);
  const [nearBottom, setNearBottom] = useState(true);
  const [panelOpen, setPanelOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [reactingId, setReactingId] = useState<number | null>(null);
  /** Poll / event message whose vote or answer is being saved. */
  const [answeringId, setAnsweringId] = useState<number | null>(null);
  const [reportId, setReportId] = useState<number | null>(null);
  const [upcoming, setUpcoming] = useState<GroupUpcomingEventViewModel[]>(space.upcomingEvents);
  const [highlightId, setHighlightId] = useState<number | null>(null);
  const reported = useReportedMessages();
  const now = useNow(60_000);

  const listRef = useRef<HTMLDivElement>(null);
  const nearBottomRef = useRef(true);
  const scrollToBottomRef = useRef(true);
  const prependAnchorRef = useRef<{ height: number; top: number } | null>(null);
  const readTimerRef = useRef<number | null>(null);
  const goneRef = useRef(false);

  const hasOlder = oldestPage < totalPages;
  const readOnly = archived || removed;
  const canPost = !isChannel && !readOnly;
  const canReact = !readOnly;

  // ── Read receipts ────────────────────────────────────────────────────────
  const markRead = useCallback(() => {
    void fetch(`/api/discussion-forum/groups/${space.id}/read`, { method: "POST" }).catch(
      () => undefined
    );
  }, [space.id]);

  const scheduleRead = useCallback(() => {
    if (document.visibilityState !== "visible") return;
    if (readTimerRef.current !== null) window.clearTimeout(readTimerRef.current);
    readTimerRef.current = window.setTimeout(() => {
      readTimerRef.current = null;
      markRead();
    }, READ_DEBOUNCE_MS);
  }, [markRead]);

  useEffect(() => {
    markRead();
    return () => {
      if (readTimerRef.current !== null) window.clearTimeout(readTimerRef.current);
    };
  }, [markRead]);

  // ── Scrolling ────────────────────────────────────────────────────────────
  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el || !hydrated) return;
    const anchor = prependAnchorRef.current;
    if (anchor) {
      // Keep the reader's place after older messages are prepended.
      el.scrollTop = el.scrollHeight - anchor.height + anchor.top;
      prependAnchorRef.current = null;
      return;
    }
    if (scrollToBottomRef.current || nearBottomRef.current) {
      el.scrollTop = el.scrollHeight;
      scrollToBottomRef.current = false;
    }
  }, [messages, hydrated]);

  const scrollToBottom = (smooth = true) => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
    nearBottomRef.current = true;
    setNearBottom(true);
    setUnseen(0);
  };

  // ── Paging ───────────────────────────────────────────────────────────────
  const fetchPage = useCallback(
    async (page: number): Promise<{ items: ForumPreviewAnswer[]; totalPages: number } | null> => {
      const response = await fetchAuthed(
        `/api/discussion-forum/groups/${space.id}/messages?page=${page}&limit=${pageSize}`,
        { cache: "no-store" }
      );
      const body = (await response.json().catch(() => null)) as MessagePage;
      if (!response.ok || !body?.ok || !body.data) {
        throw new Error(body?.error || "Unable to load messages.");
      }
      return { items: body.data, totalPages: body.totalPages ?? 1 };
    },
    [pageSize, space.id]
  );

  const loadOlder = useCallback(async () => {
    if (loadingOlder || !hasOlder) return;
    const el = listRef.current;
    try {
      setLoadingOlder(true);
      const result = await fetchPage(oldestPage + 1);
      if (!result) return;
      if (el) prependAnchorRef.current = { height: el.scrollHeight, top: el.scrollTop };
      setMessages((current) => mergeMessages(current, result.items));
      setOldestPage((page) => page + 1);
      setTotalPages(result.totalPages);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load older messages.");
    } finally {
      setLoadingOlder(false);
    }
  }, [fetchPage, hasOlder, loadingOlder, oldestPage]);

  /** After a socket reconnect: pull the newest page so missed messages show up. */
  const syncLatest = useCallback(async () => {
    try {
      const result = await fetchPage(1);
      if (result) setMessages((current) => mergeMessages(current, result.items));
    } catch {
      // Soft-fail: the next event or a reload will catch up.
    }
  }, [fetchPage]);

  // ── Realtime ─────────────────────────────────────────────────────────────
  /**
   * Swap in a newer copy of a message. Socket payloads carry no personal
   * state, so by default the member's reaction, poll ticks and event answer
   * are kept; vote / answer responses pass `keepAnswers: false`.
   */
  const replaceMessage = useCallback(
    (message: ForumPreviewAnswer, keepMyReaction = true, keepAnswers = true) => {
      setMessages((current) =>
        current.map((item) => {
          if (item.id !== message.id) return item;
          const next = keepAnswers ? keepMyAnswers(item, message) : message;
          return {
            ...next,
            myReaction: keepMyReaction ? item.myReaction ?? null : message.myReaction ?? null,
          };
        })
      );
    },
    []
  );

  const { typingLabel, notifyTyping, stopTyping } = useGroupChatRealtime({
    groupId: space.id,
    // Socket rooms are for group chats only; channels use REST (see below).
    enabled: !isChannel,
    typing: true,
    currentUserId,
    onNew: (message) => {
      const mine = Boolean(currentUserId && message.author.id === currentUserId);
      // Own messages are already in the list from the POST response.
      if (mine || nearBottomRef.current) scrollToBottomRef.current = true;
      else setUnseen((count) => count + 1);
      setMessages((current) =>
        current.some((item) => item.id === message.id)
          ? current
          : mergeMessages(current, [message])
      );
      if (message.event) setUpcoming((list) => addUpcomingEvent(list, message, Date.now()));
      if (!mine) scheduleRead();
    },
    onEdited: (message) => replaceMessage(message),
    onReaction: (message) => replaceMessage(message),
    onPollUpdated: (update) =>
      setMessages((current) => current.map((item) => applyPollCounts(item, update))),
    onEventUpdated: (change) => {
      setMessages((current) => current.map((item) => applyEventChange(item, change)));
      setUpcoming((list) => applyEventChangeToUpcoming(list, change));
    },
    onDeleted: (messageId) => {
      setMessages((current) => current.filter((item) => item.id !== messageId));
      setUpcoming((list) => list.filter((item) => item.messageId !== messageId));
    },
    onArchived: (isArchived) => {
      setArchived(isArchived);
      if (isArchived) toast.info("This group was archived. It's read-only now.");
    },
    onGroupGone: () => {
      if (goneRef.current) return;
      goneRef.current = true;
      toast.error(`This ${isChannel ? "channel" : "group"} is no longer available.`);
      router.push(listPath);
      router.refresh();
    },
    onAccessLost: (message) => {
      if (removed) return;
      setRemoved(true);
      toast.info(message || "You were removed from this group. You can still read past messages.");
      router.refresh();
    },
    refetch: () => void syncLatest(),
  });

  // Channels have no socket room: pick up new posts when the tab is back in view.
  useEffect(() => {
    if (!isChannel) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") void syncLatest();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [isChannel, syncLatest]);

  useEffect(() => {
    if (!canPost) stopTyping();
  }, [canPost, stopTyping]);

  // ── Actions ──────────────────────────────────────────────────────────────
  const sendMessage = async ({ text, files }: { text: string; files: File[] }) => {
    const form = new FormData();
    form.append("group_id", String(space.id));
    form.append("content", text);
    for (const file of files) form.append("files", file, file.name);

    const response = await fetchAuthed("/api/discussion-forum/messages", {
      method: "POST",
      body: form,
    });
    const body = (await response.json().catch(() => null)) as ApiResult<ForumPreviewAnswer>;
    if (!response.ok || !body?.ok || !body.data) {
      throw new Error(body?.error || "Unable to send message.");
    }
    const created = body.data;
    scrollToBottomRef.current = true;
    setUnseen(0);
    setMessages((current) => mergeMessages(current, [created]));
  };

  const toggleReaction = async (message: ForumPreviewAnswer, type: "like" | "dislike") => {
    if (!canReact || reactingId != null) return;
    const removing = message.myReaction === type;
    try {
      setReactingId(message.id);
      const response = await fetchAuthed(`/api/discussion-forum/messages/${message.id}/reactions`, {
        method: removing ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(removing ? {} : { reaction_type: type }),
      });
      const body = (await response.json().catch(() => null)) as ApiResult<ForumPreviewAnswer>;
      if (!response.ok || !body?.ok) {
        throw new Error(body?.error || "Unable to update reaction.");
      }
      if (body.data) {
        replaceMessage({ ...body.data, myReaction: body.data.myReaction ?? null }, false);
      } else if (removing) {
        replaceMessage(
          {
            ...message,
            myReaction: null,
            reactionTypeCount: {
              ...message.reactionTypeCount,
              [type]: Math.max(0, message.reactionTypeCount[type] - 1),
            },
          },
          false
        );
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update reaction.");
    } finally {
      setReactingId(null);
    }
  };

  // ── Polls & events ───────────────────────────────────────────────────────
  /**
   * POST a vote / answer with an optimistic update; roll back on error.
   * Resolves to the saved message (or the optimistic one if the API sent
   * none), or `null` when it failed.
   */
  const saveAnswer = async (
    message: ForumPreviewAnswer,
    optimistic: ForumPreviewAnswer,
    url: string,
    body: unknown,
    fallbackError: string
  ): Promise<ForumPreviewAnswer | null> => {
    setAnsweringId(message.id);
    replaceMessage(optimistic, true, false);
    try {
      const response = await fetchAuthed(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = (await response.json().catch(() => null)) as ApiResult<ForumPreviewAnswer>;
      if (!response.ok || !result?.ok) throw new Error(result?.error || fallbackError);
      // The response has the server's counts and this member's own ticks / answer.
      if (result.data) replaceMessage(result.data, true, false);
      return result.data ?? optimistic;
    } catch (error) {
      replaceMessage(message, true, false);
      toast.error(error instanceof Error ? error.message : fallbackError);
      return null;
    } finally {
      setAnsweringId(null);
    }
  };

  const votePoll = (message: ForumPreviewAnswer, optionIds: number[]) => {
    if (!message.poll || readOnly || answeringId != null) return;
    void saveAnswer(
      message,
      { ...message, poll: optimisticVote(message.poll, optionIds) },
      `/api/discussion-forum/messages/${message.id}/poll-vote`,
      { option_ids: optionIds },
      "Unable to save your vote."
    );
  };

  const respondToEvent = async (message: ForumPreviewAnswer, response: ForumEventResponse | null) => {
    if (!message.event || readOnly || answeringId != null) return;
    const before = upcoming;
    setUpcoming((list) =>
      list.map((item) => (item.messageId === message.id ? optimisticRespond(item, response) : item))
    );
    const saved = await saveAnswer(
      message,
      { ...message, event: optimisticRespond(message.event, response) },
      `/api/discussion-forum/messages/${message.id}/event-response`,
      { response },
      "Unable to save your answer."
    );
    // Keep the side list in step with what the chat settled on.
    if (!saved?.event) {
      setUpcoming(before);
      return;
    }
    const settled = saved.event;
    setUpcoming((list) =>
      list.map((item) =>
        item.messageId === message.id
          ? { ...item, counts: settled.counts, myResponse: settled.myResponse }
          : item
      )
    );
  };

  /** Scroll the chat to a message (loading older pages if needed), then flash it. */
  const jumpToMessage = async (messageId: number) => {
    setPanelOpen(false);
    const find = () => document.getElementById(`forum-msg-${messageId}`);
    let target = find();
    let page = oldestPage;
    for (let tries = 0; !target && tries < 5 && page < totalPages; tries += 1) {
      try {
        const result = await fetchPage(page + 1);
        if (!result) break;
        page += 1;
        setMessages((current) => mergeMessages(current, result.items));
        setOldestPage(page);
        setTotalPages(result.totalPages);
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        target = find();
      } catch {
        break;
      }
    }
    if (!target) {
      toast.info("That event is further back in the chat. Scroll up to find it.");
      return;
    }
    target.scrollIntoView({ behavior: "smooth", block: "center" });
    setHighlightId(messageId);
    window.setTimeout(() => setHighlightId((current) => (current === messageId ? null : current)), 2200);
  };

  const startEdit = (message: ForumPreviewAnswer) => {
    if (!canEditForumMessage(message.createdAt)) {
      toast.error("Messages can only be edited within 4 hours of sending.");
      return;
    }
    setEditingId(message.id);
    setEditDraft(toEditableText(message.content));
  };

  const saveEdit = async (messageId: number) => {
    const content = editDraft.trim();
    if (!content) {
      toast.error("A message can't be empty.");
      return;
    }
    try {
      setSavingEdit(true);
      const response = await fetchAuthed(`/api/discussion-forum/messages/${messageId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const body = (await response.json().catch(() => null)) as ApiResult<ForumPreviewAnswer>;
      if (!response.ok || !body?.ok || !body.data) {
        throw new Error(body?.error || "Unable to edit message.");
      }
      replaceMessage(body.data);
      setEditingId(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to edit message.");
    } finally {
      setSavingEdit(false);
    }
  };

  const confirmDelete = async () => {
    if (deleteId == null) return;
    try {
      setDeleting(true);
      const response = await fetchAuthed(`/api/discussion-forum/messages/${deleteId}`, {
        method: "DELETE",
      });
      const body = (await response.json().catch(() => null)) as ApiResult<unknown>;
      if (!response.ok || !body?.ok) {
        throw new Error(body?.error || "Unable to delete message.");
      }
      const removedId = deleteId;
      setMessages((current) => current.filter((item) => item.id !== removedId));
      setDeleteId(null);
      toast.success("Message deleted.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to delete message.");
    } finally {
      setDeleting(false);
    }
  };

  // ── Render helpers ───────────────────────────────────────────────────────
  const rows = useMemo(() => {
    return messages.map((message, index) => {
      const previous = messages[index - 1];
      const day = forumDayKey(message.createdAt);
      const newDay = !previous || forumDayKey(previous.createdAt) !== day;
      const continuesRun =
        !newDay &&
        previous !== undefined &&
        previous.author.id === message.author.id &&
        timeOf(message) - timeOf(previous) < RUN_GAP_MS;
      return { message, newDay, continuesRun };
    });
  }, [messages]);

  const renderActions = (message: ForumPreviewAnswer, mine: boolean) => {
    const like = message.reactionTypeCount.like;
    const dislike = message.reactionTypeCount.dislike;
    // Polls can't be edited; events are edited from the admin panel only.
    const editable =
      mine &&
      canPost &&
      !message.poll &&
      !message.event &&
      message.content.trim() &&
      canEditForumMessage(message.createdAt);
    const isReported = reported.has(message.id);
    return (
      <div
        className={cn(
          "mt-1 flex flex-wrap items-center gap-1",
          mine && !isChannel && "justify-end"
        )}
      >
        <button
          type="button"
          onClick={() => void toggleReaction(message, "like")}
          disabled={!canReact || reactingId === message.id}
          aria-pressed={message.myReaction === "like"}
          aria-label={message.myReaction === "like" ? "Remove like" : "Like"}
          className={cn(
            reactionButton,
            message.myReaction === "like"
              ? "border-orange-200 bg-orange-50 text-orange-700"
              : "border-transparent text-neutral-500 hover:border-neutral-200 hover:bg-white hover:text-orange-600",
            like === 0 && message.myReaction !== "like" && "md:opacity-0 md:group-hover/msg:opacity-100 md:focus-visible:opacity-100"
          )}
        >
          <ThumbsUp className="size-3" aria-hidden />
          {like > 0 ? formatForumCount(like) : null}
        </button>
        <button
          type="button"
          onClick={() => void toggleReaction(message, "dislike")}
          disabled={!canReact || reactingId === message.id}
          aria-pressed={message.myReaction === "dislike"}
          aria-label={message.myReaction === "dislike" ? "Remove dislike" : "Dislike"}
          className={cn(
            reactionButton,
            message.myReaction === "dislike"
              ? "border-red-200 bg-red-50 text-red-600"
              : "border-transparent text-neutral-500 hover:border-neutral-200 hover:bg-white hover:text-neutral-800",
            dislike === 0 && message.myReaction !== "dislike" && "md:opacity-0 md:group-hover/msg:opacity-100 md:focus-visible:opacity-100"
          )}
        >
          <ThumbsDown className="size-3" aria-hidden />
          {dislike > 0 ? formatForumCount(dislike) : null}
        </button>
        {mine ? (
          <span className="flex items-center gap-0.5 md:opacity-0 md:transition-opacity md:group-focus-within/msg:opacity-100 md:group-hover/msg:opacity-100">
            {editable ? (
              <button
                type="button"
                onClick={() => startEdit(message)}
                className="inline-flex size-6 items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-white hover:text-orange-600"
                aria-label="Edit message"
                title="Edit"
              >
                <Pencil className="size-3" aria-hidden />
              </button>
            ) : null}
            {!readOnly ? (
              <button
                type="button"
                onClick={() => setDeleteId(message.id)}
                className="inline-flex size-6 items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-white hover:text-red-600"
                aria-label="Delete message"
                title="Delete"
              >
                <Trash2 className="size-3" aria-hidden />
              </button>
            ) : null}
          </span>
        ) : !isChannel ? (
          <button
            type="button"
            onClick={() => setReportId(message.id)}
            disabled={isReported}
            className={cn(
              "inline-flex h-6 items-center gap-1 rounded-full px-1.5 text-[11px] font-medium transition-colors",
              isReported
                ? "cursor-default text-neutral-400"
                : "text-neutral-500 hover:bg-white hover:text-red-600 md:opacity-0 md:group-focus-within/msg:opacity-100 md:group-hover/msg:opacity-100 md:focus-visible:opacity-100"
            )}
            aria-label={isReported ? "Reported" : "Report message"}
            title={isReported ? "You reported this" : "Report"}
          >
            <Flag className="size-3" aria-hidden />
            {isReported ? "Reported" : null}
          </button>
        ) : null}
      </div>
    );
  };

  const renderEditor = (messageId: number) => (
    <div className="w-full min-w-[min(18rem,70vw)] space-y-2">
      <label htmlFor={`edit-${messageId}`} className="sr-only">
        Edit message
      </label>
      <textarea
        id={`edit-${messageId}`}
        value={editDraft}
        onChange={(event) => setEditDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setEditingId(null);
          if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) void saveEdit(messageId);
        }}
        rows={3}
        autoFocus
        disabled={savingEdit}
        className="w-full resize-y rounded-lg border border-neutral-300 bg-white px-3 py-2 text-body-sm text-neutral-900 focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100"
      />
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => setEditingId(null)}
          disabled={savingEdit}
          className="rounded-[6px] border border-neutral-300 bg-white px-3 py-1.5 text-caption font-medium text-neutral-700 hover:bg-neutral-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => void saveEdit(messageId)}
          disabled={savingEdit}
          className="btn-primary rounded-[6px] px-3 py-1.5 text-caption font-semibold disabled:opacity-50"
        >
          {savingEdit ? "Saving…" : "Save"}
        </button>
      </div>
    </div>
  );

  const renderChatMessage = (message: ForumPreviewAnswer, continuesRun: boolean) => {
    const mine = Boolean(currentUserId && message.author.id === currentUserId);
    const moderated = message.status === "moderated";
    const isEditing = editingId === message.id;

    return (
      <div
        id={`forum-msg-${message.id}`}
        className={cn(
          "group/msg flex scroll-mt-16 gap-2.5 rounded-xl transition-colors duration-700",
          mine ? "flex-row-reverse" : "flex-row",
          continuesRun ? "mt-0.5" : "mt-3",
          highlightId === message.id && "bg-orange-100/70"
        )}
      >
        <div className="w-8 shrink-0">
          {!continuesRun && !mine ? (
            <ForumAvatar
              name={message.author.fullName}
              src={message.author.profilePicturePath}
              className="size-8"
              textClassName="text-[11px]"
            />
          ) : null}
        </div>
        <div className={cn("flex min-w-0 max-w-[min(85%,34rem)] flex-col", mine ? "items-end" : "items-start")}>
          {!continuesRun ? (
            <p className={cn("mb-0.5 flex flex-wrap items-center gap-1.5 text-caption", mine && "justify-end")}>
              {!mine ? (
                <span className="font-semibold text-neutral-800">{message.author.fullName}</span>
              ) : null}
              {!mine ? <RoleBadge userType={message.author.userType} /> : null}
              <time dateTime={message.createdAt} className="text-neutral-500">
                {formatForumClock(message.createdAt)}
              </time>
            </p>
          ) : null}

          {isEditing ? (
            renderEditor(message.id)
          ) : (
            <>
              {message.poll ? (
                <ForumPollCard
                  question={message.content}
                  poll={message.poll}
                  canVote={!readOnly}
                  saving={answeringId === message.id}
                  onVote={(optionIds) => votePoll(message, optionIds)}
                  tone={mine ? "mine" : "theirs"}
                />
              ) : message.event ? (
                <ForumEventCard
                  title={message.content}
                  event={message.event}
                  canRespond={!readOnly}
                  saving={answeringId === message.id}
                  onRespond={(response) => void respondToEvent(message, response)}
                  tone={mine ? "mine" : "theirs"}
                />
              ) : message.content.trim() ? (
                <div
                  className={cn(
                    "rounded-2xl border px-3 py-2 text-body-sm leading-relaxed text-neutral-800",
                    mine
                      ? "rounded-tr-md border-orange-200 bg-orange-50"
                      : "rounded-tl-md border-neutral-200 bg-white",
                    continuesRun && (mine ? "rounded-tr-2xl" : "rounded-tl-2xl")
                  )}
                >
                  <MessageBody content={message.content} />
                </div>
              ) : null}
              <ForumAttachments
                attachments={message.attachments}
                variant="chat"
                align={mine ? "end" : "start"}
                tone={mine ? "mine" : "theirs"}
                className="w-full"
              />
              {message.editedAt || moderated ? (
                <p className="mt-0.5 text-[11px] text-neutral-400">
                  {message.editedAt ? "Edited" : null}
                  {message.editedAt && moderated ? " · " : null}
                  {moderated ? <span className="font-medium text-amber-600">Moderated</span> : null}
                </p>
              ) : null}
              {renderActions(message, mine)}
            </>
          )}
        </div>
      </div>
    );
  };

  const renderChannelPost = (message: ForumPreviewAnswer, continuesRun: boolean) => {
    const mine = Boolean(currentUserId && message.author.id === currentUserId);
    const isEditing = editingId === message.id;
    return (
      <article
        className={cn(
          "group/msg rounded-xl border border-orange-100 bg-white px-4 py-3 shadow-sm",
          continuesRun ? "mt-2" : "mt-4"
        )}
      >
        <header className="flex items-center gap-2.5">
          <ForumAvatar
            name={message.author.fullName}
            src={message.author.profilePicturePath}
            className="size-8"
            textClassName="text-[11px]"
          />
          <p className="flex min-w-0 flex-wrap items-center gap-1.5 text-caption">
            <span className="font-semibold text-neutral-900">{message.author.fullName}</span>
            <RoleBadge userType={message.author.userType} />
            <time dateTime={message.createdAt} className="text-neutral-500">
              {formatForumClock(message.createdAt)}
            </time>
            {message.editedAt ? <span className="text-neutral-400">· Edited</span> : null}
          </p>
        </header>
        <div className="mt-2 pl-0 sm:pl-10.5">
          {isEditing ? (
            renderEditor(message.id)
          ) : (
            <>
              <MessageBody content={message.content} className="text-body-sm leading-relaxed text-neutral-800" />
              <ForumAttachments attachments={message.attachments} variant="post" />
              {renderActions(message, mine)}
            </>
          )}
        </div>
      </article>
    );
  };

  // Events drop off the list once they're over (answers close then).
  const visibleUpcoming = upcoming.filter((item) => now == null || now < eventClosesAt(item));

  const infoPanel = (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <section aria-label="About">
        <h3 className="text-body font-bold text-neutral-900">About</h3>
        <p className="mt-1.5 whitespace-pre-line text-body-sm font-medium leading-relaxed text-neutral-700">
          {space.description ||
            (isChannel
              ? "Announcements and updates from the Rodha team."
              : "A group for discussing doubts and preparing together.")}
        </p>
      </section>

      <section aria-label="Details">
        <SpaceDetails space={space} />
      </section>

      {!isChannel && visibleUpcoming.length ? (
        <section aria-labelledby="forum-upcoming-events" className="shrink-0">
          <h3 id="forum-upcoming-events" className="mb-1.5 flex items-baseline gap-1.5 text-body font-bold text-neutral-900">
            Upcoming events
            <span className="font-normal text-neutral-500">{visibleUpcoming.length}</span>
          </h3>
          <ul className="max-h-56 space-y-1 overflow-y-auto overscroll-contain pr-1">
            {visibleUpcoming.map((item) => {
              const tile = eventDateTile(item.startAt);
              const live = now != null && now >= Date.parse(item.startAt);
              return (
                <li key={item.messageId}>
                  <button
                    type="button"
                    onClick={() => void jumpToMessage(item.messageId)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-left transition-colors hover:bg-section-cream"
                  >
                    <span className="flex w-10 shrink-0 flex-col items-center overflow-hidden rounded-md border border-orange-200 bg-white" aria-hidden>
                      <span className="w-full bg-orange-500 text-center text-[9px] font-bold tracking-wider text-white">{tile.month}</span>
                      <span className="py-0.5 text-body-sm font-bold leading-none text-neutral-900">{tile.day}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body-sm font-semibold text-neutral-900">{item.title}</span>
                      <span className="block truncate text-[11px] text-neutral-500">
                        {live ? (
                          <span className="font-semibold text-emerald-600">Happening now</span>
                        ) : (
                          formatEventWhen(item.startAt, item.endAt).split(" · ")[1] ?? ""
                        )}
                        {item.myResponse ? (
                          <span className="ml-1 font-semibold text-orange-600">
                            · {item.myResponse === "going" ? "Going" : item.myResponse === "maybe" ? "Maybe" : "Not going"}
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <ForumSpaceMembers
        members={space.members}
        memberCount={space.memberCount}
        currentUserId={currentUserId}
        className="min-h-48 flex-1"
      />
    </div>
  );

  const emptyLabel = isChannel
    ? "No posts in this channel yet. New announcements will show up here."
    : readOnly
      ? "No messages in this group."
      : "No messages yet. Say hello and start the conversation!";

  return (
    <div className="flex h-[calc(100dvh-9rem)] min-h-[28rem] overflow-hidden rounded-xl border border-orange-100 bg-white shadow-sm sm:h-[calc(100dvh-6.5rem)] md:h-[calc(100dvh-7.5rem)]">
      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-section-beige bg-section-beige/60 px-3 py-2.5 sm:px-4">
          <Link
            href={listPath}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-neutral-600 transition-colors hover:bg-white hover:text-orange-600"
            aria-label={isChannel ? "Back to channels" : "Back to groups"}
          >
            <ArrowLeft className="size-4" aria-hidden />
          </Link>
          <ForumGroupIcon name={space.name} src={space.iconUrl} className="size-10 rounded-lg" />
          <div className="min-w-0 flex-1">
            <h1 className="flex min-w-0 items-center gap-2 text-body font-bold text-neutral-900">
              <span className="truncate">{space.name}</span>
              {isChannel ? (
                <Megaphone className="size-4 shrink-0 text-orange-500" aria-label="Channel" />
              ) : null}
              {archived ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-[4px] bg-neutral-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-neutral-700">
                  <Archive className="size-3" aria-hidden />
                  Archived
                </span>
              ) : null}
            </h1>
            <p className="truncate text-caption text-neutral-500" aria-live="polite">
              {typingLabel ? (
                <span className="text-orange-600">{typingLabel}</span>
              ) : (
                <>
                  {formatForumCountLabel(space.memberCount, "member")}
                  {isChannel ? " · Channel" : " · Group"}
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPanelOpen(true)}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 text-caption font-semibold text-neutral-700 transition-colors hover:border-orange-300 hover:text-orange-600 xl:hidden"
            aria-haspopup="dialog"
          >
            <Users className="size-4" aria-hidden />
            <span className="hidden sm:inline">Members</span>
            <Info className="size-4 sm:hidden" aria-hidden />
          </button>
        </header>

        <div className="relative min-h-0 flex-1">
          <div
            ref={listRef}
            role="log"
            aria-label={isChannel ? "Channel posts" : "Messages"}
            aria-busy={!hydrated || loadingOlder}
            className="h-full overflow-y-auto overscroll-contain bg-section-cream/60 px-3 pb-4 sm:px-5"
            onScroll={(event) => {
              const el = event.currentTarget;
              const atBottom =
                el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX;
              nearBottomRef.current = atBottom;
              setNearBottom(atBottom);
              if (atBottom && unseen) {
                setUnseen(0);
                scheduleRead();
              }
              if (el.scrollTop < LOAD_OLDER_AT_PX && hasOlder && !loadingOlder) void loadOlder();
            }}
          >
            {!hydrated ? (
              <div className="space-y-4 pt-6" aria-hidden>
                {[0, 1, 2, 3].map((item) => (
                  <div key={item} className={cn("flex gap-2.5", item % 2 && "flex-row-reverse")}>
                    <div className="size-8 animate-pulse rounded-full bg-neutral-200" />
                    <div className="h-12 w-2/3 max-w-sm animate-pulse rounded-2xl bg-neutral-200/70" />
                  </div>
                ))}
              </div>
            ) : (
              <>
                <div className="flex justify-center pt-3">
                  {hasOlder ? (
                    <button
                      type="button"
                      onClick={() => void loadOlder()}
                      disabled={loadingOlder}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 text-caption font-medium text-neutral-600 transition-colors hover:border-orange-300 hover:text-orange-600 disabled:opacity-60"
                    >
                      {loadingOlder ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : null}
                      {loadingOlder ? "Loading…" : "Load earlier messages"}
                    </button>
                  ) : messages.length ? (
                    <p className="text-caption text-neutral-400">
                      {isChannel ? "This is the first post." : "This is the start of the conversation."}
                    </p>
                  ) : null}
                </div>

                {messages.length === 0 ? (
                  <div className="flex h-[70%] flex-col items-center justify-center gap-2 text-center">
                    {isChannel ? (
                      <Megaphone className="size-8 text-orange-300" aria-hidden />
                    ) : (
                      <Users className="size-8 text-orange-300" aria-hidden />
                    )}
                    <p className="max-w-xs text-body-sm text-neutral-600">{emptyLabel}</p>
                  </div>
                ) : (
                  rows.map(({ message, newDay, continuesRun }) => (
                    <Fragment key={message.id}>
                      {newDay ? (
                        <div className="sticky top-0 z-10 flex justify-center py-2" role="separator">
                          <span className="rounded-full border border-section-beige bg-white/95 px-3 py-0.5 text-[11px] font-semibold text-neutral-600 shadow-sm">
                            {formatForumDayLabel(message.createdAt)}
                          </span>
                        </div>
                      ) : null}
                      {isChannel
                        ? renderChannelPost(message, continuesRun)
                        : renderChatMessage(message, continuesRun)}
                    </Fragment>
                  ))
                )}
              </>
            )}
          </div>

          {!nearBottom ? (
            <button
              type="button"
              onClick={() => scrollToBottom()}
              className="absolute bottom-3 left-1/2 z-20 inline-flex h-9 -translate-x-1/2 items-center gap-1.5 rounded-full border border-orange-200 bg-white px-3.5 text-caption font-semibold text-orange-700 shadow-[0_8px_24px_rgba(15,23,42,0.12)] transition hover:border-orange-300 hover:bg-orange-50"
            >
              <ArrowDown className="size-3.5 shrink-0" aria-hidden />
              {unseen > 0
                ? `${unseen} new ${unseen === 1 ? "message" : "messages"}`
                : "Scroll to bottom"}
            </button>
          ) : null}
        </div>

        <footer className="border-t border-neutral-100 bg-white p-2.5 sm:p-3">
          {removed && !archived ? (
            <p className="flex items-center justify-center gap-2 rounded-lg bg-neutral-50 px-3 py-2.5 text-center text-caption text-neutral-600">
              <UserX className="size-4 shrink-0" aria-hidden />
              You&apos;re no longer a member of this group. You can read past messages, but not send new ones.
            </p>
          ) : archived ? (
            <p className="flex items-center justify-center gap-2 rounded-lg bg-neutral-50 px-3 py-2.5 text-center text-caption text-neutral-600">
              <Archive className="size-4 shrink-0" aria-hidden />
              This {isChannel ? "channel" : "group"} is archived. You can read messages, but not send new ones.
            </p>
          ) : isChannel ? (
            <p className="flex items-center justify-center gap-2 rounded-lg bg-orange-50/70 px-3 py-2.5 text-center text-caption text-neutral-700">
              <Megaphone className="size-4 shrink-0 text-orange-500" aria-hidden />
              Only admins post in this channel. New posts show up when you open or come back to it.
            </p>
          ) : (
            <ForumChatComposer
              canSendImage={space.canSendImage}
              canSendVideo={space.canSendVideo}
              placeholder={`Message ${space.name}`}
              allowVoiceNotes={!isChannel}
              onTyping={notifyTyping}
              onStopTyping={stopTyping}
              onSubmit={sendMessage}
            />
          )}
        </footer>
      </div>

      {/* Info + members: side column on xl */}
      <aside
        aria-label={isChannel ? "Channel info" : "Group info"}
        className="hidden w-72 shrink-0 flex-col border-l border-neutral-100 bg-white p-4 xl:flex"
      >
        {infoPanel}
      </aside>

      {/* …and a drawer below xl */}
      {panelOpen ? (
        <div className="fixed inset-0 z-50 xl:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/50"
            aria-label="Close"
            tabIndex={-1}
            onClick={() => setPanelOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={isChannel ? "Channel info" : "Group info"}
            className="absolute inset-y-0 right-0 flex w-[min(22rem,88vw)] flex-col bg-white shadow-2xl"
            onKeyDown={(event) => {
              if (event.key === "Escape") setPanelOpen(false);
            }}
          >
            <div className="flex items-center justify-between border-b border-neutral-100 px-4 py-3">
              <p className="truncate text-body font-semibold text-neutral-900">{space.name}</p>
              <button
                type="button"
                autoFocus
                onClick={() => setPanelOpen(false)}
                className="inline-flex size-8 items-center justify-center rounded-lg text-neutral-600 transition-colors hover:bg-neutral-100"
                aria-label="Close"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col p-4">{infoPanel}</div>
          </div>
        </div>
      ) : null}

      {!isChannel ? (
        <ForumReportDialog
          messageId={reportId}
          noun="message"
          onClose={() => setReportId(null)}
        />
      ) : null}

      <ConfirmDialog
        open={deleteId != null}
        title="Delete this message?"
        description="It will be removed for everyone in the group. This can't be undone."
        confirmLabel={deleting ? "Deleting…" : "Delete"}
        confirming={deleting}
        variant="danger"
        onConfirm={() => void confirmDelete()}
        onCancel={() => {
          if (!deleting) setDeleteId(null);
        }}
      />
    </div>
  );
}
