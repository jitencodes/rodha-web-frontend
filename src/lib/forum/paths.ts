/** Route helpers for the Discussion Forum (`app/(website)/discussion-forum`). */

export const FORUM_HOME_PATH = "/discussion-forum";
export const FORUM_GROUPS_PATH = "/discussion-forum/groups";
export const FORUM_ASK_PATH = "/discussion-forum/ask";
/** Logged-in study groups (`group_chat`). */
export const FORUM_STUDY_GROUPS_PATH = "/discussion-forum/study-groups";
/** Logged-in broadcast channels (`broadcast_channel`). */
export const FORUM_CHANNELS_PATH = "/discussion-forum/channels";

/**
 * Static segments under `/discussion-forum` that shadow a group slug.
 * A group whose seoSlug matches one of these cannot be opened by slug.
 */
export const FORUM_RESERVED_SEGMENTS = [
  "groups",
  "ask",
  "study-groups",
  "channels",
] as const;

export type ForumSpaceKind = "study-group" | "channel";

export function forumSpaceListPath(kind: ForumSpaceKind): string {
  return kind === "channel" ? FORUM_CHANNELS_PATH : FORUM_STUDY_GROUPS_PATH;
}

/** Study groups and channels are opened by numeric id (they may have no seoSlug). */
export function forumSpacePath(kind: ForumSpaceKind, groupId: number): string {
  return `${forumSpaceListPath(kind)}/${groupId}`;
}

/** Which space section the pathname is in, if any. */
export function forumSpaceKindFromPathname(pathname: string): ForumSpaceKind | null {
  if (pathname === FORUM_STUDY_GROUPS_PATH || pathname.startsWith(`${FORUM_STUDY_GROUPS_PATH}/`)) {
    return "study-group";
  }
  if (pathname === FORUM_CHANNELS_PATH || pathname.startsWith(`${FORUM_CHANNELS_PATH}/`)) {
    return "channel";
  }
  return null;
}

export function forumGroupPath(groupSlug: string): string {
  return `${FORUM_HOME_PATH}/${encodeURIComponent(groupSlug)}`;
}

export function forumTopicPath(groupSlug: string, topicSlug: string): string {
  return `${forumGroupPath(groupSlug)}/${encodeURIComponent(topicSlug)}`;
}

export function forumGroupAskPath(groupSlug: string): string {
  return `${forumGroupPath(groupSlug)}/ask`;
}

export function forumLoginHref(nextPath: string): string {
  return `/login?next=${encodeURIComponent(nextPath)}`;
}

/** Group slug for the current pathname, or null on home / groups / ask pages. */
export function forumGroupSlugFromPathname(pathname: string): string | null {
  if (!pathname.startsWith(`${FORUM_HOME_PATH}/`)) return null;
  const segment = pathname.slice(FORUM_HOME_PATH.length + 1).split("/")[0];
  if (!segment) return null;
  if ((FORUM_RESERVED_SEGMENTS as readonly string[]).includes(segment)) {
    return null;
  }
  return decodeURIComponent(segment);
}
