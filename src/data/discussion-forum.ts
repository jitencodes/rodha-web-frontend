import type {
  ForumEventViewModel,
  ForumPollViewModel,
  ForumTopicTagViewModel,
  ReactionCountItem,
} from "@/lib/api/modules/groups/types";

/**
 * Client-facing Discussion Forum shapes (topic + replies) returned by the
 * `/api/discussion-forum/*` route handlers. Built from the Groups App API view
 * models in `src/lib/api/modules/groups/ui.ts`. Topics are questions,
 * messages are replies. Reaction chips come from `reactionCounts` (admin master).
 */

export type ForumPreviewAuthor = {
  id: string;
  fullName: string;
  profilePicturePath: string | null;
  reputation?: number;
  /** `userType` from the API (ADMIN / MENTOR / STUDENT), when sent. */
  userType?: string | null;
};

export type ForumPreviewQuestion = {
  id: number;
  groupId: number;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  answerCount: number;
  lastActivityAt: string;
  createdAt: string;
  author: ForumPreviewAuthor;
  tags: ForumTopicTagViewModel[];
  isPinned: boolean;
};

export type ForumPreviewAttachment = {
  id: number;
  filePath: string;
  fileName: string;
  mimeType: string;
  isImage: boolean;
  isVideo: boolean;
};

export type ForumPreviewAnswer = {
  id: number;
  topicId: number;
  content: string;
  createdAt: string;
  editedAt: string | null;
  author: ForumPreviewAuthor;
  /** Master-based reaction counts — chips under the message. */
  reactionCounts: ReactionCountItem[];
  /** Id of the reaction the logged-in user placed (null = none). */
  myReactionTypeId: number | null;
  /** @deprecated Compat. */
  reactionTypeCount: { like: number; dislike: number };
  /** @deprecated Use `myReactionTypeId`. */
  myReaction?: "like" | "dislike" | null;
  attachments: ForumPreviewAttachment[];
  /** Null for top-level posts; parent id for threaded replies. */
  parentMessageId?: number | null;
  replyCount?: number;
  /** API status (`active` / `moderated`). */
  status?: string | null;
  /** Group chat poll (the question is `content`). */
  poll?: ForumPollViewModel | null;
  /** Group chat event (the title is `content`). */
  event?: ForumEventViewModel | null;
};
