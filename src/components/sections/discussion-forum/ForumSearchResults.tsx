"use client";

import { useForumSearchPending } from "@/lib/forum/search-pending";
import { cn } from "@/lib/utils";

type ForumSearchResultsProps = {
  children: React.ReactNode;
  /** Skeleton rows shown while a search is loading. */
  rows?: number;
  /** `topics` adds the stats columns of the topic table. */
  variant?: "list" | "topics";
};

const bar = "forum-shimmer rounded";

/**
 * Results area of a forum search page. While a search is in flight (from
 * any search box) it shows shimmer rows right away, so typing feels instant;
 * the real results replace them as soon as they render.
 */
export function ForumSearchResults({ children, rows = 6, variant = "list" }: ForumSearchResultsProps) {
  const pending = useForumSearchPending();
  if (!pending) return <>{children}</>;

  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Searching…</span>
      <ul aria-hidden>
        {Array.from({ length: rows }, (_, index) => (
          <li
            key={index}
            className={cn(
              "flex items-center gap-3 border-b border-neutral-100 px-4 py-3.5 last:border-b-0 sm:px-5",
              index % 2 === 1 && "bg-section-cream/40"
            )}
          >
            <div className={cn(bar, "size-10 shrink-0 rounded-xl")} />
            <div className="min-w-0 flex-1 space-y-2">
              <div className={cn(bar, "h-3.5")} style={{ width: `${70 - (index % 3) * 15}%` }} />
              <div className={cn(bar, "h-3")} style={{ width: `${45 - (index % 2) * 12}%` }} />
            </div>
            {variant === "topics" ? (
              <div className="hidden shrink-0 gap-6 sm:flex">
                <div className={cn(bar, "h-3 w-10")} />
                <div className={cn(bar, "h-3 w-16")} />
              </div>
            ) : (
              <div className={cn(bar, "hidden h-3 w-14 shrink-0 sm:block")} />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
