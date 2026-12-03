import { toForumPlainText } from "@/lib/api/modules/groups/mapper";
import type {
  ForumMessageViewModel,
  ForumTopicViewModel,
} from "@/lib/api/modules/groups/types";
import { forumTopicPath } from "@/lib/forum/paths";
import {
  breadcrumbJsonLd,
  collectionPageJsonLd,
  discussionForumPostingJsonLd,
} from "@/lib/structured-data";

type ForumCommentNode = {
  text: string;
  datePublished: string;
  authorName: string;
  url: string;
  comments: ForumCommentNode[];
};

/** Build nested Comment trees from the loaded topic thread (SSR JSON-LD). */
function buildForumComments(
  messages: ForumMessageViewModel[],
  topicPath: string
): ForumCommentNode[] {
  const byId = new Set(messages.map((message) => message.id));
  const byParent = new Map<number | null, ForumMessageViewModel[]>();

  for (const message of messages) {
    const parent =
      message.parentMessageId != null && byId.has(message.parentMessageId)
        ? message.parentMessageId
        : null;
    const list = byParent.get(parent) ?? [];
    list.push(message);
    byParent.set(parent, list);
  }

  const mapComment = (message: ForumMessageViewModel): ForumCommentNode | null => {
    const text = toForumPlainText(message.content);
    if (!text && message.attachments.length === 0) return null;
    const children = (byParent.get(message.id) ?? [])
      .map(mapComment)
      .filter((item): item is ForumCommentNode => item != null);
    return {
      text: text || "Attachment",
      datePublished: message.createdAt,
      authorName: message.author.fullName || "Rodha member",
      url: `${topicPath}#post-${message.id}`,
      comments: children,
    };
  };

  return (byParent.get(null) ?? [])
    .map(mapComment)
    .filter((item): item is ForumCommentNode => item != null);
}

export function forumTopicJsonLdScripts(input: {
  forumName: string;
  forumSlug: string;
  forumHref: string;
  homeHref: string;
  topic: ForumTopicViewModel;
  replies: ForumMessageViewModel[];
}) {
  const topicPath = forumTopicPath(input.forumSlug, input.topic.slug);
  const text =
    toForumPlainText(input.topic.content) ||
    input.topic.excerpt ||
    input.topic.title;
  const datePublished =
    input.topic.createdAt ||
    input.topic.lastActivityAt ||
    new Date().toISOString();
  const dateModified =
    input.topic.lastActivityAt &&
    input.topic.lastActivityAt !== datePublished
      ? input.topic.lastActivityAt
      : undefined;

  return [
    breadcrumbJsonLd([
      { label: "Home", href: "/" },
      { label: "Discussion Forum", href: input.homeHref },
      { label: input.forumName, href: input.forumHref },
      { label: input.topic.title },
    ]),
    discussionForumPostingJsonLd({
      headline: input.topic.seoTitle || input.topic.title,
      text,
      url: topicPath,
      datePublished,
      dateModified,
      authorName: input.topic.author.fullName || "Rodha student",
      commentCount: input.topic.replyCount,
      comments: buildForumComments(input.replies, topicPath),
    }),
  ];
}

export function forumCollectionJsonLdScripts(input: {
  name: string;
  description: string;
  url: string;
  breadcrumbs: Array<{ label: string; href?: string }>;
  items?: Array<{ name: string; url: string }>;
}) {
  return [
    breadcrumbJsonLd(input.breadcrumbs),
    collectionPageJsonLd({
      name: input.name,
      description: input.description,
      url: input.url,
      items: input.items,
    }),
  ];
}
