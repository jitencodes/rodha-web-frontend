import { Pin } from "lucide-react";

import type { ForumTopicTagViewModel } from "@/lib/api/modules/groups/types";
import { cn } from "@/lib/utils";

type ForumTopicBadgesProps = {
  tags?: ForumTopicTagViewModel[];
  isPinned?: boolean;
  /** Cap visible tags (compact rows); the rest collapse into "+N". */
  maxTags?: number;
  size?: "sm" | "md";
  className?: string;
};

const SIZE = {
  sm: "h-5 gap-1 px-1.5 text-[10px]",
  md: "h-6 gap-1 px-2 text-[11px]",
} as const;

/** "Pinned" pill + admin tags for a forum topic. Renders nothing when both are empty. */
export function ForumTopicBadges({
  tags = [],
  isPinned = false,
  maxTags,
  size = "sm",
  className,
}: ForumTopicBadgesProps) {
  if (!isPinned && !tags.length) return null;

  const visible = typeof maxTags === "number" ? tags.slice(0, maxTags) : tags;
  const hidden = tags.length - visible.length;
  const chip = cn(
    "inline-flex max-w-[12rem] shrink-0 items-center rounded-full border font-semibold leading-none",
    SIZE[size]
  );

  return (
    <ul className={cn("flex flex-wrap items-center gap-1.5", className)} aria-label="Topic labels">
      {isPinned ? (
        <li className={cn(chip, "border-orange-200 bg-orange-50 text-orange-700")}>
          <Pin className="size-3 shrink-0 rotate-45" aria-hidden />
          Pinned
        </li>
      ) : null}
      {visible.map((tag) => (
        <li
          key={tag.id}
          className={cn(chip, "border-neutral-200 bg-neutral-50 text-neutral-600")}
          title={tag.name}
        >
          <span className="truncate">#{tag.name}</span>
        </li>
      ))}
      {hidden > 0 ? (
        <li
          className={cn(chip, "border-neutral-200 bg-white text-neutral-500")}
          title={tags.slice(visible.length).map((tag) => tag.name).join(", ")}
        >
          +{hidden}
        </li>
      ) : null}
    </ul>
  );
}
