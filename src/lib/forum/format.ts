export function formatForumRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const diffMs = Date.now() - date.getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min${mins === 1 ? "" : "s"} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatForumCount(n: number): string {
  if (n >= 1000) {
    return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, "")}k`;
  }
  return String(n);
}

/** "1 member", "12 topics", "1.2k replies". */
export function formatForumCountLabel(n: number, singular: string, plural = `${singular}s`): string {
  return `${formatForumCount(n)} ${n === 1 ? singular : plural}`;
}

/** Backend rejects edits after this window (API: “Edit window of 4 hour(s)…”). */
export const FORUM_MESSAGE_EDIT_WINDOW_MS = 4 * 60 * 60 * 1000;

/** Whether a message/answer may still be edited (client gate matching API policy). */
export function canEditForumMessage(
  createdAt: string | null | undefined,
  nowMs: number = Date.now()
): boolean {
  if (!createdAt?.trim()) return false;
  const createdMs = Date.parse(createdAt);
  if (Number.isNaN(createdMs)) return false;
  return nowMs - createdMs < FORUM_MESSAGE_EDIT_WINDOW_MS;
}

export type ForumRole = "admin" | "mentor" | "student" | "member";

/** Normalise an API `userType` / member role to a badge role. */
export function forumRoleOf(value: string | null | undefined): ForumRole {
  const key = value?.trim().toLowerCase() ?? "";
  if (key.includes("admin")) return "admin";
  if (key.includes("mentor") || key.includes("teacher") || key.includes("faculty")) return "mentor";
  if (key.includes("student")) return "student";
  return "member";
}

export const FORUM_ROLE_LABEL: Record<ForumRole, string> = {
  admin: "Admin",
  mentor: "Mentor",
  student: "Student",
  member: "Member",
};

/** Light-theme badge colours. Students get no badge in chat (the default role). */
export const FORUM_ROLE_BADGE_CLASS: Record<ForumRole, string> = {
  admin: "bg-orange-100 text-orange-700",
  mentor: "bg-sky-100 text-sky-700",
  student: "bg-neutral-100 text-neutral-600",
  member: "bg-neutral-100 text-neutral-600",
};

/** "10:42 am" */
export function formatForumClock(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

/** Chat day separator: "Today", "Yesterday", "Mon, 3 Nov" or "3 Nov 2025". */
export function formatForumDayLabel(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOf(now) - startOf(date)) / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days > 1 && days < 7) {
    return date.toLocaleDateString(undefined, { weekday: "long" });
  }
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
}

/** Local calendar-day key used to group chat messages. */
export function forumDayKey(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}
