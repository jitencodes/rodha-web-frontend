"use client";

import { Check, ChartBar, Loader2 } from "lucide-react";

import type { ForumPollViewModel } from "@/lib/api/modules/groups/types";
import { formatForumCountLabel } from "@/lib/forum/format";
import { cn } from "@/lib/utils";

type ForumPollCardProps = {
  /** The poll question (message `content`, plain text or HTML). */
  question: string;
  poll: ForumPollViewModel;
  /** False for archived groups, removed members, or while signed out. */
  canVote: boolean;
  saving?: boolean;
  /** Every option that should be ticked after this tap (`[]` removes the vote). */
  onVote: (optionIds: number[]) => void;
  tone?: "mine" | "theirs";
  className?: string;
};

function plainQuestion(value: string): string {
  return value
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .trim();
}

/**
 * WhatsApp-style poll in a group chat: tap to vote, tap another to change,
 * tap your choice again to remove it. Bars use votes / total voters. No
 * voter names (members only see counts and their own ticks).
 */
export function ForumPollCard({
  question,
  poll,
  canVote,
  saving = false,
  onVote,
  tone = "theirs",
  className,
}: ForumPollCardProps) {
  const ticked = poll.options.filter((option) => option.votedByMe).map((option) => option.id);
  const hasVoted = ticked.length > 0;

  const toggle = (optionId: number) => {
    if (!canVote || saving) return;
    const isTicked = ticked.includes(optionId);
    if (poll.allowMultiple) {
      onVote(isTicked ? ticked.filter((id) => id !== optionId) : [...ticked, optionId]);
    } else {
      onVote(isTicked ? [] : [optionId]);
    }
  };

  return (
    <div
      className={cn(
        "w-full min-w-[min(17rem,72vw)] max-w-sm rounded-2xl border px-3.5 py-3",
        tone === "mine" ? "border-orange-200 bg-orange-50" : "border-neutral-200 bg-white",
        className
      )}
    >
      <p className="flex items-start gap-2 text-body-sm font-semibold leading-snug text-neutral-900">
        <ChartBar className="mt-0.5 size-4 shrink-0 text-orange-500" aria-hidden />
        <span className="min-w-0 whitespace-pre-line break-words">{plainQuestion(question)}</span>
      </p>
      <p className="mt-1 flex items-center gap-1.5 pl-6 text-[11px] text-neutral-500">
        {poll.allowMultiple ? "Select one or more" : "Select one"}
        {saving ? <Loader2 className="size-3 animate-spin text-orange-500" aria-label="Saving vote" /> : null}
      </p>

      <ul
        className="mt-2.5 space-y-2"
        role={poll.allowMultiple ? "group" : "radiogroup"}
        aria-label={plainQuestion(question)}
      >
        {poll.options.map((option) => {
          const percent = poll.totalVoters > 0 ? Math.round((option.voteCount / poll.totalVoters) * 100) : 0;
          return (
            <li key={option.id}>
              <button
                type="button"
                role={poll.allowMultiple ? "checkbox" : "radio"}
                aria-checked={option.votedByMe}
                onClick={() => toggle(option.id)}
                disabled={!canVote || saving}
                className={cn(
                  "group/opt w-full rounded-xl px-1.5 py-1 text-left transition-colors",
                  canVote ? "cursor-pointer hover:bg-black/[0.03]" : "cursor-default",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                )}
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className={cn(
                      "inline-flex size-[18px] shrink-0 items-center justify-center border-2 transition-colors",
                      poll.allowMultiple ? "rounded-[5px]" : "rounded-full",
                      option.votedByMe
                        ? "border-orange-500 bg-orange-500 text-white"
                        : canVote
                          ? "border-neutral-300 bg-white group-hover/opt:border-orange-400"
                          : "border-neutral-200 bg-neutral-50"
                    )}
                    aria-hidden
                  >
                    {option.votedByMe ? <Check className="size-3" strokeWidth={3} /> : null}
                  </span>
                  <span className="min-w-0 flex-1 break-words text-body-sm text-neutral-800">{option.text}</span>
                  <span className="shrink-0 text-caption font-semibold tabular-nums text-neutral-600">
                    {option.voteCount}
                  </span>
                </span>
                <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-neutral-200/80 pl-0" aria-hidden>
                  <span
                    className={cn(
                      "block h-full rounded-full transition-[width] duration-500 ease-out",
                      option.votedByMe ? "bg-orange-500" : "bg-orange-300"
                    )}
                    style={{ width: `${percent}%` }}
                  />
                </span>
                <span className="sr-only">
                  {option.voteCount} votes, {percent}%{option.votedByMe ? ", your vote" : ""}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <p className="mt-2.5 border-t border-black/5 pt-2 text-center text-[11px] font-medium text-neutral-500">
        {poll.totalVoters > 0 ? formatForumCountLabel(poll.totalVoters, "vote") : "No votes yet"}
        {canVote && hasVoted ? " · Tap your choice again to remove it" : null}
        {!canVote ? " · Voting closed" : null}
      </p>
    </div>
  );
}
