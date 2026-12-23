/**
 * Doubt-forum privacy only: topic authors and replies show as "Anonymous"
 * except the logged-in viewer, who sees their own name. Study groups and
 * channels keep real names. Forum mappers strip names / photos before data
 * leaves the server; the UI restores the viewer's own from the session.
 */
export const FORUM_ANONYMOUS_NAME = "Anonymous";

export type ForumViewer = {
  id: string;
  fullName: string;
  profilePicturePath: string | null;
};

export type ForumPersonDisplay = {
  fullName: string;
  profilePicturePath: string | null;
  isSelf: boolean;
};

export function isForumSelf(
  viewer: ForumViewer | null | undefined,
  userId: string | null | undefined
): boolean {
  const id = userId?.trim();
  return Boolean(viewer?.id && id && viewer.id === id);
}

export function resolveForumPerson(
  viewer: ForumViewer | null | undefined,
  userId: string | null | undefined
): ForumPersonDisplay {
  if (viewer && isForumSelf(viewer, userId)) {
    return {
      fullName: viewer.fullName.trim() || FORUM_ANONYMOUS_NAME,
      profilePicturePath: viewer.profilePicturePath,
      isSelf: true,
    };
  }
  return { fullName: FORUM_ANONYMOUS_NAME, profilePicturePath: null, isSelf: false };
}
