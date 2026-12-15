import Link from "next/link";
import { Archive, ChevronRight } from "lucide-react";

import { ForumGroupIcon } from "@/components/sections/discussion-forum/ForumGroupIcon";
import type { GroupSpaceViewModel } from "@/lib/api/modules/groups/types";
import { formatForumCount, formatForumRelativeTime } from "@/lib/forum/format";
import { forumSpacePath, type ForumSpaceKind } from "@/lib/forum/paths";
import { cn } from "@/lib/utils";

type ForumSpaceListProps = {
  kind: ForumSpaceKind;
  spaces: GroupSpaceViewModel[];
  emptyState: React.ReactNode;
  className?: string;
};

/** Study group / channel rows: icon, name, last message, members, last activity. */
export function ForumSpaceList({ kind, spaces, emptyState, className }: ForumSpaceListProps) {
  if (!spaces.length) return <>{emptyState}</>;

  return (
    <ul className={cn("min-w-0", className)}>
      {spaces.map((space) => {
        const lastActive = space.lastActivityAt ? formatForumRelativeTime(space.lastActivityAt) : "";
        const preview = space.lastMessagePreview || space.description;
        return (
          <li key={space.id} className="forum-row border-b border-neutral-100 last:border-b-0">
            <Link
              href={forumSpacePath(kind, space.id)}
              className="group flex items-center gap-3 px-4 py-3 sm:px-5"
            >
              <ForumGroupIcon name={space.name} src={space.iconUrl} className="size-11 rounded-xl" />
              <div className="min-w-0 flex-1">
                <p className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-body-sm font-semibold text-neutral-900 transition-colors group-hover:text-orange-600">
                    {space.name}
                  </span>
                  {space.isArchived ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-[4px] bg-neutral-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-neutral-700">
                      <Archive className="size-3" aria-hidden />
                      Archived
                    </span>
                  ) : null}
                </p>
                {preview ? (
                  <p className="line-clamp-1 text-caption text-neutral-600">{preview}</p>
                ) : null}
                <p className="mt-0.5 text-caption text-neutral-500 sm:hidden">
                  {formatForumCount(space.memberCount)} members
                  {lastActive ? ` · ${lastActive}` : null}
                </p>
              </div>
              <div className="hidden w-20 shrink-0 text-center sm:block">
                <p className="text-body-sm font-semibold tabular-nums text-neutral-800">
                  {formatForumCount(space.memberCount)}
                </p>
                <p className="text-caption text-neutral-500">Members</p>
              </div>
              <div className="hidden w-28 shrink-0 lg:block">
                <p className="text-caption text-neutral-500">Last activity</p>
                <p className="text-caption font-medium text-neutral-700">{lastActive || "—"}</p>
              </div>
              <ChevronRight className="size-4 shrink-0 text-neutral-400" aria-hidden />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
