"use client";

import { Ban, CalendarDays, Check, CircleHelp, Clock, Loader2, MapPin, Video, X } from "lucide-react";

import type { ForumEventResponse, ForumEventViewModel } from "@/lib/api/modules/groups/types";
import { eventDateTile, eventPhase, formatEventWhen, formatStartsIn } from "@/lib/forum/events";
import { useNow } from "@/hooks/useNow";
import { cn } from "@/lib/utils";

type ForumEventCardProps = {
  /** Event title (message `content`). */
  title: string;
  event: ForumEventViewModel;
  /** False for archived groups / removed members. Cancelled or past events close on their own. */
  canRespond: boolean;
  saving?: boolean;
  /** `null` clears the answer. */
  onRespond: (response: ForumEventResponse | null) => void;
  tone?: "mine" | "theirs";
  className?: string;
};

const RESPONSES: { value: ForumEventResponse; label: string; icon: typeof Check }[] = [
  { value: "going", label: "Going", icon: Check },
  { value: "maybe", label: "Maybe", icon: CircleHelp },
  { value: "not_going", label: "Not going", icon: X },
];

function plainTitle(value: string): string {
  return value.replace(/<[^>]*>/g, "").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").trim();
}

/**
 * Group chat event: when, where, Join link, live counts and the member's
 * Going / Maybe / Not going answer (tap the chosen one again to clear it).
 * Answers close when the event ends (or at the start without an end time),
 * or when it's cancelled. No names: members only see counts.
 */
export function ForumEventCard({
  title,
  event,
  canRespond,
  saving = false,
  onRespond,
  tone = "theirs",
  className,
}: ForumEventCardProps) {
  const now = useNow();
  const phase = eventPhase(event, now);
  const open = canRespond && phase !== "cancelled" && phase !== "ended";
  const tile = eventDateTile(event.startAt);
  const cancelled = phase === "cancelled";

  return (
    <div
      className={cn(
        "w-full min-w-[min(17rem,72vw)] max-w-sm overflow-hidden rounded-2xl border",
        tone === "mine" ? "border-orange-200 bg-orange-50" : "border-neutral-200 bg-white",
        className
      )}
    >
      <div className="flex gap-3 px-3.5 pt-3">
        <div
          className={cn(
            "flex w-12 shrink-0 flex-col items-center overflow-hidden rounded-lg border text-center",
            cancelled ? "border-neutral-200 bg-neutral-50" : "border-orange-200 bg-white"
          )}
          aria-hidden
        >
          <span
            className={cn(
              "w-full py-0.5 text-[10px] font-bold tracking-wider text-white",
              cancelled ? "bg-neutral-400" : "bg-orange-500"
            )}
          >
            {tile.month}
          </span>
          <span className={cn("py-1 text-lg font-bold leading-none", cancelled ? "text-neutral-400" : "text-neutral-900")}>
            {tile.day}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-orange-600">
              <CalendarDays className="size-3" aria-hidden />
              Event
            </span>
            {phase === "cancelled" ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-1.5 py-px text-[10px] font-semibold text-red-600">
                <Ban className="size-3" aria-hidden />
                Cancelled
              </span>
            ) : phase === "ended" ? (
              <span className="rounded-full bg-neutral-100 px-1.5 py-px text-[10px] font-semibold text-neutral-600">Ended</span>
            ) : phase === "live" ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-1.5 py-px text-[10px] font-semibold text-emerald-700">
                <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" aria-hidden />
                Happening now
              </span>
            ) : now != null ? (
              <span className="rounded-full bg-orange-100 px-1.5 py-px text-[10px] font-semibold text-orange-700">
                Starts {formatStartsIn(event.startAt, now)}
              </span>
            ) : null}
          </p>
          <p
            className={cn(
              "mt-0.5 break-words text-body-sm font-bold leading-snug",
              cancelled ? "text-neutral-500 line-through decoration-neutral-400" : "text-neutral-900"
            )}
          >
            {plainTitle(title)}
          </p>
          <p className="mt-1 flex items-start gap-1.5 text-caption text-neutral-600">
            <Clock className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            <time dateTime={event.startAt}>{formatEventWhen(event.startAt, event.endAt)}</time>
          </p>
          {event.location ? (
            <p className="mt-0.5 flex items-start gap-1.5 text-caption text-neutral-600">
              <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              <span className="min-w-0 break-words">{event.location}</span>
            </p>
          ) : null}
        </div>
      </div>

      {event.description ? (
        <p className="mx-3.5 mt-2 whitespace-pre-line break-words text-caption leading-relaxed text-neutral-700">
          {event.description}
        </p>
      ) : null}

      {event.meetingLink && !cancelled && phase !== "ended" ? (
        <div className="mx-3.5 mt-2.5">
          <a
            href={event.meetingLink}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-caption font-semibold transition-colors",
              phase === "live"
                ? "bg-emerald-600 text-white hover:bg-emerald-700"
                : "border border-orange-300 bg-white text-orange-700 hover:bg-orange-50"
            )}
          >
            <Video className="size-3.5" aria-hidden />
            Join meeting
          </a>
        </div>
      ) : null}

      <p className="mx-3.5 mt-2.5 text-[11px] font-medium text-neutral-500">
        <span className="tabular-nums">{event.counts.going}</span> going ·{" "}
        <span className="tabular-nums">{event.counts.maybe}</span> maybe ·{" "}
        <span className="tabular-nums">{event.counts.notGoing}</span> not going
      </p>

      <div className="mt-2 border-t border-black/5 px-2 py-2">
        {open ? (
          <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Your answer">
            {RESPONSES.map(({ value, label, icon: Icon }) => {
              const selected = event.myResponse === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={saving}
                  onClick={() => onRespond(selected ? null : value)}
                  className={cn(
                    "inline-flex h-8 items-center justify-center gap-1 rounded-lg text-caption font-semibold transition-colors disabled:opacity-60",
                    selected
                      ? value === "going"
                        ? "bg-emerald-600 text-white"
                        : value === "maybe"
                          ? "bg-amber-500 text-white"
                          : "bg-neutral-700 text-white"
                      : "bg-black/[0.04] text-neutral-700 hover:bg-orange-100 hover:text-orange-700"
                  )}
                >
                  {saving && selected ? (
                    <Loader2 className="size-3.5 animate-spin" aria-hidden />
                  ) : (
                    <Icon className="size-3.5" aria-hidden />
                  )}
                  {label}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="py-1 text-center text-[11px] text-neutral-500">
            {cancelled
              ? "This event was cancelled."
              : phase === "ended"
                ? "This event is over."
                : "Answers are closed."}
            {event.myResponse ? (
              <>
                {" "}
                You answered{" "}
                <span className="font-semibold text-neutral-700">
                  {RESPONSES.find((item) => item.value === event.myResponse)?.label}
                </span>
                .
              </>
            ) : null}
          </p>
        )}
      </div>
    </div>
  );
}
