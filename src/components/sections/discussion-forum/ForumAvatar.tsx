"use client";

import { useState } from "react";
import Image from "next/image";
import { UserRound } from "lucide-react";

import { useForumViewer } from "@/components/sections/discussion-forum/ForumViewer";
import { FORUM_ANONYMOUS_NAME, resolveForumPerson } from "@/lib/forum/anonymity";
import { cn } from "@/lib/utils";

type ForumAvatarProps = {
  name: string;
  /** Profile picture URL from the API. Falls back to initials when missing or broken. */
  src?: string | null;
  /**
   * Forum member id. When set, name / photo come from the anonymity rule
   * (viewer sees their own, everyone else is Anonymous) instead of `name` / `src`.
   */
  userId?: string | null;
  className?: string;
  textClassName?: string;
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

/** Profile photo, or an initials circle in Rodha orange (light forum theme). */
export function ForumAvatar({
  name: nameProp,
  src: srcProp,
  userId,
  className,
  textClassName,
}: ForumAvatarProps) {
  const viewer = useForumViewer();
  const [failed, setFailed] = useState(false);
  const person = userId !== undefined ? resolveForumPerson(viewer, userId) : null;
  const name = person ? person.fullName : nameProp;
  const src = person ? person.profilePicturePath : srcProp;

  if (src && !failed) {
    return (
      <Image
        src={src}
        alt={name}
        width={64}
        height={64}
        sizes="64px"
        onError={() => setFailed(true)}
        className={cn("shrink-0 rounded-full object-cover", className)}
      />
    );
  }

  // <span> keeps the fallback valid inside text elements (e.g. a <p> meta line).
  return (
    <span
      role="img"
      aria-label={name}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-orange-100 font-semibold text-orange-700 select-none",
        className
      )}
    >
      {name === FORUM_ANONYMOUS_NAME ? (
        <UserRound className="size-[60%]" strokeWidth={2} aria-hidden />
      ) : (
        <span className={cn("leading-none", textClassName)}>{getInitials(name)}</span>
      )}
    </span>
  );
}
