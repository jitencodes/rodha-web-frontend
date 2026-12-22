"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";

import { ForumAvatar } from "@/components/sections/discussion-forum/ForumAvatar";
import { useForumViewer } from "@/components/sections/discussion-forum/ForumViewer";
import type { GroupMemberViewModel } from "@/lib/api/modules/groups/types";
import { resolveForumPerson } from "@/lib/forum/anonymity";
import {
  FORUM_ROLE_BADGE_CLASS,
  FORUM_ROLE_LABEL,
  formatForumCount,
  forumRoleOf,
  type ForumRole,
} from "@/lib/forum/format";
import { cn } from "@/lib/utils";

type ForumSpaceMembersProps = {
  members: GroupMemberViewModel[];
  memberCount: number;
  currentUserId: string | null;
  className?: string;
};

const ROLE_ORDER: Record<ForumRole, number> = { admin: 0, mentor: 1, student: 2, member: 3 };

/** Searchable member roster: you first, then admins, mentors and everyone else. */
export function ForumSpaceMembers({
  members,
  memberCount,
  currentUserId,
  className,
}: ForumSpaceMembersProps) {
  const [query, setQuery] = useState("");
  const viewer = useForumViewer();

  const sorted = useMemo(
    () =>
      [...members].sort((a, b) => {
        if (currentUserId) {
          const byMe = Number(b.id === currentUserId) - Number(a.id === currentUserId);
          if (byMe) return byMe;
        }
        return ROLE_ORDER[forumRoleOf(a.role)] - ROLE_ORDER[forumRoleOf(b.role)];
      }),
    [members, currentUserId]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sorted;
    return sorted.filter(
      (member) =>
        resolveForumPerson(viewer, member.id).fullName.toLowerCase().includes(q) ||
        member.role.toLowerCase().includes(q)
    );
  }, [query, sorted, viewer]);

  return (
    <section aria-label="Members" className={cn("flex min-h-0 flex-col", className)}>
      <h3 className="flex items-baseline gap-1.5 text-body font-bold text-neutral-900">
        Members
        <span className="font-normal text-neutral-500">{formatForumCount(memberCount)}</span>
      </h3>

      {members.length > 6 ? (
        <label className="relative mt-2 block">
          <span className="sr-only">Search members</span>
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-neutral-400"
            aria-hidden
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by role…"
            autoComplete="off"
            className="forum-search-input h-8 w-full rounded-lg border border-neutral-200 bg-white pl-8 pr-8 text-caption text-neutral-900 placeholder:text-neutral-400 focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear member search"
              className="absolute right-1.5 top-1/2 inline-flex size-5 -translate-y-1/2 items-center justify-center rounded-full text-neutral-400 transition-colors hover:bg-orange-50 hover:text-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
            >
              <X className="size-3" aria-hidden />
            </button>
          ) : null}
        </label>
      ) : null}

      <ul className="mt-2 min-h-0 flex-1 space-y-0.5 overflow-y-auto overscroll-contain pr-1">
        {filtered.map((member) => {
          const role = forumRoleOf(member.role);
          const isMe = Boolean(currentUserId && member.id === currentUserId);
          return (
            <li
              key={member.id}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-1.5 py-1.5",
                isMe ? "bg-orange-50 ring-1 ring-orange-100" : "hover:bg-section-cream"
              )}
            >
              <ForumAvatar
                name={member.fullName}
                userId={member.id}
                className="size-8"
                textClassName="text-[11px]"
              />
              <p className={cn("min-w-0 flex-1 truncate text-body-sm text-neutral-800", isMe && "font-semibold")}>
                {resolveForumPerson(viewer, member.id).fullName}
                {isMe ? <span className="ml-1 text-caption font-normal text-orange-600">(You)</span> : null}
              </p>
              {role !== "student" && role !== "member" ? (
                <span
                  className={cn(
                    "shrink-0 rounded-[4px] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                    FORUM_ROLE_BADGE_CLASS[role]
                  )}
                >
                  {FORUM_ROLE_LABEL[role]}
                </span>
              ) : null}
            </li>
          );
        })}
        {filtered.length === 0 ? (
          <li className="px-1.5 py-3 text-center text-caption text-neutral-500">
            {members.length ? `No members match “${query.trim()}”.` : "The member list isn't available."}
          </li>
        ) : null}
      </ul>
    </section>
  );
}
