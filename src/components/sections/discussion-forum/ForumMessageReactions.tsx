"use client";

import { useEffect, useRef, useState } from "react";
import { SmilePlus } from "lucide-react";

import type { ForumPreviewAnswer } from "@/data/discussion-forum";
import type { ReactionMasterItem } from "@/lib/api/modules/groups/types";
import { formatForumCount } from "@/lib/forum/format";
import { cn } from "@/lib/utils";

type ForumMessageReactionsProps = {
  message: ForumPreviewAnswer;
  picker: ReactionMasterItem[];
  disabled?: boolean;
  busy?: boolean;
  /** Compact chips for chat bubbles; larger for forum thread cards. */
  size?: "sm" | "md";
  className?: string;
  onReact: (reactionTypeId: number) => void;
};

const chipBase =
  "inline-flex h-6 items-center gap-1 rounded-full border px-2 text-[11px] font-medium tabular-nums transition-colors disabled:opacity-50";

/**
 * Master-driven reaction chips + emoji picker.
 * Tap a chip to toggle that reaction; open the picker for other reactions.
 */
export function ForumMessageReactions({
  message,
  picker,
  disabled = false,
  busy = false,
  size = "sm",
  className,
  onReact,
}: ForumMessageReactionsProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointer(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, [open]);

  const counts = message.reactionCounts ?? [];
  const mine = message.myReactionTypeId ?? null;
  const hasCounts = counts.length > 0;
  const showPickerButton = picker.length > 0 && !disabled;

  return (
    <div ref={rootRef} className={cn("relative flex flex-wrap items-center gap-1", className)}>
      {counts.map((item) => {
        const isMine = mine === item.reactionTypeId;
        return (
          <button
            key={item.reactionTypeId}
            type="button"
            disabled={disabled || busy}
            aria-pressed={isMine}
            aria-label={
              isMine
                ? `Remove ${item.name || "reaction"}`
                : `React with ${item.name || item.emoji}`
            }
            title={item.name || item.emoji}
            onClick={() => onReact(item.reactionTypeId)}
            className={cn(
              chipBase,
              size === "md" && "h-7 gap-1.5 px-2.5 text-[12px]",
              isMine
                ? "border-orange-200 bg-orange-50 text-orange-700"
                : "border-neutral-200 bg-white text-neutral-700 hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
            )}
          >
            <span aria-hidden className="leading-none">
              {item.emoji}
            </span>
            {item.count > 0 ? formatForumCount(item.count) : null}
          </button>
        );
      })}

      {showPickerButton ? (
        <div className="relative">
          <button
            type="button"
            disabled={busy}
            aria-expanded={open}
            aria-haspopup="listbox"
            aria-label="Add reaction"
            title="Add reaction"
            onClick={() => setOpen((v) => !v)}
            className={cn(
              chipBase,
              "border-transparent text-neutral-500 hover:border-neutral-200 hover:bg-white hover:text-orange-600",
              !hasCounts &&
                "md:opacity-0 md:group-hover/msg:opacity-100 md:focus-visible:opacity-100",
              size === "md" && "h-7 px-2.5"
            )}
          >
            <SmilePlus className={size === "md" ? "size-3.5" : "size-3"} aria-hidden />
          </button>

          {open ? (
            <div
              role="listbox"
              aria-label="Reactions"
              className="absolute bottom-full left-1/2 z-30 mb-1.5 flex -translate-x-1/2 flex-nowrap items-center gap-1 overflow-x-auto whitespace-nowrap rounded-xl border border-neutral-200 bg-white p-1.5 shadow-lg [scrollbar-width:none]"
            >
              {picker.map((item) => {
                const isMine = mine === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={isMine}
                    title={item.name}
                    disabled={busy}
                    onClick={() => {
                      setOpen(false);
                      onReact(item.id);
                    }}
                    className={cn(
                      "inline-flex size-8 items-center justify-center rounded-lg text-lg transition-colors hover:bg-orange-50",
                      isMine && "bg-orange-100 ring-1 ring-orange-200"
                    )}
                  >
                    <span aria-hidden>{item.emoji}</span>
                    <span className="sr-only">{item.name}</span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
