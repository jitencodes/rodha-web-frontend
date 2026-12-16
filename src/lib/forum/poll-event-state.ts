import type { ForumPreviewAnswer } from "@/data/discussion-forum";
import type { EventChange, PollCountsUpdate } from "@/hooks/useGroupChatRealtime";
import type {
  ForumEventResponse,
  ForumEventViewModel,
  ForumPollViewModel,
  GroupUpcomingEventViewModel,
} from "@/lib/api/modules/groups/types";

/**
 * Chat state helpers for polls and events. Socket payloads (and some REST
 * responses, e.g. reactions) always send `votedByMe: false` /
 * `myResponse: null`, so the member's own ticks and answer are kept from
 * the current state unless the payload is the vote / answer response itself.
 */

export function keepMyAnswers(previous: ForumPreviewAnswer, next: ForumPreviewAnswer): ForumPreviewAnswer {
  let poll = next.poll ?? null;
  if (poll && previous.poll) {
    const mine = new Set(previous.poll.options.filter((option) => option.votedByMe).map((option) => option.id));
    poll = { ...poll, options: poll.options.map((option) => ({ ...option, votedByMe: mine.has(option.id) })) };
  }
  let event = next.event ?? null;
  if (event && previous.event) event = { ...event, myResponse: previous.event.myResponse };
  return { ...next, poll, event };
}

/** Live counts from `poll:updated` (ticks unchanged). */
export function applyPollCounts(message: ForumPreviewAnswer, update: PollCountsUpdate): ForumPreviewAnswer {
  if (message.id !== update.messageId || !message.poll) return message;
  const counts = new Map(update.options.map((option) => [option.id, option.voteCount]));
  return {
    ...message,
    poll: {
      ...message.poll,
      totalVoters: update.totalVoters,
      options: message.poll.options.map((option) => ({
        ...option,
        voteCount: counts.get(option.id) ?? option.voteCount,
      })),
    },
  };
}

function chatMatches(message: ForumPreviewAnswer, change: EventChange): boolean {
  if (change.messageId != null) return message.id === change.messageId;
  return change.eventId != null && message.event?.id === change.eventId;
}

function upcomingMatches(item: GroupUpcomingEventViewModel, change: EventChange): boolean {
  if (change.messageId != null) return item.messageId === change.messageId;
  return change.eventId != null && item.id === change.eventId;
}

function mergeEvent(event: ForumEventViewModel, change: EventChange): ForumEventViewModel {
  if (change.event) return { ...change.event, myResponse: event.myResponse };
  return { ...event, ...change.patch };
}

/** `event:updated` (answers, edits, cancel) on a chat message. */
export function applyEventChange(message: ForumPreviewAnswer, change: EventChange): ForumPreviewAnswer {
  if (!message.event || !chatMatches(message, change)) return message;
  return {
    ...message,
    content: change.title ?? message.content,
    event: mergeEvent(message.event, change),
  };
}

/** `event:updated` on the group's upcoming list (cancelled ones drop out). */
export function applyEventChangeToUpcoming(
  list: GroupUpcomingEventViewModel[],
  change: EventChange
): GroupUpcomingEventViewModel[] {
  return list
    .map((item) =>
      upcomingMatches(item, change)
        ? { ...item, ...mergeEvent(item, change), title: change.title ?? item.title }
        : item
    )
    .filter((item) => item.status !== "cancelled")
    .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));
}

/** Add a newly posted event (from `message:new`) to the upcoming list. */
export function addUpcomingEvent(
  list: GroupUpcomingEventViewModel[],
  message: ForumPreviewAnswer,
  now: number
): GroupUpcomingEventViewModel[] {
  const event = message.event;
  if (!event || event.status === "cancelled") return list;
  if (Date.parse(event.endAt ?? event.startAt) <= now) return list;
  if (list.some((item) => item.messageId === message.id)) return list;
  const title = message.content.replace(/<[^>]*>/g, "").trim();
  return [...list, { ...event, messageId: message.id, title }]
    .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt))
    .slice(0, 10);
}

/** Optimistic poll after a tap: ticks + counts as the server will compute them. */
export function optimisticVote(poll: ForumPollViewModel, optionIds: number[]): ForumPollViewModel {
  const next = new Set(optionIds);
  const hadVoted = poll.options.some((option) => option.votedByMe);
  const willVote = next.size > 0;
  return {
    ...poll,
    totalVoters: Math.max(0, poll.totalVoters + (willVote ? 1 : 0) - (hadVoted ? 1 : 0)),
    options: poll.options.map((option) => {
      const ticked = next.has(option.id);
      return {
        ...option,
        votedByMe: ticked,
        voteCount: Math.max(0, option.voteCount + (ticked ? 1 : 0) - (option.votedByMe ? 1 : 0)),
      };
    }),
  };
}

const COUNT_KEY: Record<ForumEventResponse, "going" | "maybe" | "notGoing"> = {
  going: "going",
  maybe: "maybe",
  not_going: "notGoing",
};

/** Optimistic event answer: move the member's count to the new answer. */
export function optimisticRespond<T extends ForumEventViewModel>(event: T, response: ForumEventResponse | null): T {
  const counts = { ...event.counts };
  if (event.myResponse) counts[COUNT_KEY[event.myResponse]] = Math.max(0, counts[COUNT_KEY[event.myResponse]] - 1);
  if (response) counts[COUNT_KEY[response]] += 1;
  return { ...event, counts, myResponse: response };
}
