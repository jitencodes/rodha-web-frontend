import { FORUM_ANONYMOUS_NAME } from "@/lib/forum/anonymity";
import { isForumVideoAttachment } from "@/lib/forum/attachments";

import type {
  AppGroupType,
  DoubtForumApi,
  DoubtForumCreatorViewModel,
  DoubtForumListApi,
  DoubtForumListViewModel,
  DoubtForumUserApi,
  DoubtForumViewModel,
  ForumMessageApi,
  ForumMessageAttachmentApi,
  ForumMessageAttachmentViewModel,
  ForumMessageListApi,
  ForumMessageListViewModel,
  ForumMessageReactionResultApi,
  ForumMessageReactionResultViewModel,
  ForumMessageViewModel,
  ForumRailTopicsApi,
  ForumRailTopicsViewModel,
  ForumReactionType,
  ReactionCountItem,
  ReactionMasterItem,
  ForumTopicApi,
  ForumTopicAuthorApi,
  ForumTopicAuthorViewModel,
  ForumTopicLastMessageApi,
  ForumTopicLastPostViewModel,
  ForumTopicListApi,
  ForumTopicListViewModel,
  ForumTopicTagApi,
  ForumTopicTagViewModel,
  ForumTopicViewModel,
  GroupDetailViewModel,
  GroupMediaPermissions,
  GroupMemberApi,
  GroupMemberRoleApi,
  GroupMemberViewModel,
  GroupMembershipApi,
  GroupMembershipViewModel,
  GroupSpaceDetailViewModel,
  GroupSpaceListViewModel,
  GroupSpaceViewModel,
  ForumEventResponse,
  ForumEventViewModel,
  ForumPollViewModel,
  GroupEventApi,
  GroupPollApi,
  GroupUpcomingEventApi,
  GroupUpcomingEventViewModel,
  ReportReasonApi,
  ReportReasonViewModel,
} from "./types";

function asCount(value: number | null | undefined): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? Math.floor(value)
    : 0;
}

function asNonNegativeCount(value: number | null | undefined): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : 0;
}

function asHttpUrl(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) return null;
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }
  return null;
}

/** Strip tags / entities for card titles and excerpts. */
export function toForumPlainText(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/** Keeps "not returned" (null) distinct from a real zero. */
function asOptionalCount(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : null;
}

function mapLastPost(
  message: ForumTopicLastMessageApi | null | undefined
): ForumTopicLastPostViewModel | null {
  const createdAt = message?.createdAt?.trim() ?? "";
  if (!message || !createdAt) return null;
  return {
    authorId: message.user?.id?.trim() || null,
    authorName: FORUM_ANONYMOUS_NAME,
    createdAt,
  };
}

/**
 * `anonymous` is for doubt-forum topics / replies only. Study-group and
 * channel messages keep the real name and photo.
 */
function mapAuthor(
  author: ForumTopicAuthorApi | null | undefined,
  anonymous = false
): ForumTopicAuthorViewModel {
  return {
    id: author?.id?.trim() || "",
    fullName: anonymous
      ? FORUM_ANONYMOUS_NAME
      : author?.fullName?.trim() || "Member",
    profilePicturePath: anonymous ? null : asHttpUrl(author?.profilePicturePath),
    userType: author?.userType?.trim() || null,
  };
}

function mapCreator(
  user: DoubtForumUserApi | null | undefined
): DoubtForumCreatorViewModel | null {
  const fullName = user?.fullName?.trim() ?? "";
  if (!fullName) return null;
  const role =
    user?.userType?.trim() ||
    (user?.email?.toLowerCase().includes("admin") ? "Admin" : "Member");
  return {
    id: user?.id?.trim() || "",
    fullName,
    role,
  };
}

/** `latest_topics` / `trending_topics`; null when the API sent neither. */
export function mapForumRailTopics(
  data: ForumRailTopicsApi | null | undefined
): ForumRailTopicsViewModel | null {
  if (!data || (!Array.isArray(data.latest_topics) && !Array.isArray(data.trending_topics))) {
    return null;
  }
  return {
    latest: mapForumTopics(data.latest_topics),
    trending: mapForumTopics(data.trending_topics),
  };
}

export function mapDoubtForum(
  forum: DoubtForumApi
): DoubtForumViewModel | null {
  if (forum.isArchived || forum.deletedAt) return null;

  const name = forum.name?.trim() ?? "";
  if (!name || !Number.isFinite(forum.id)) return null;

  const slug = forum.seoSlug?.trim() || String(forum.id);

  return {
    id: forum.id,
    name,
    description: forum.description?.trim() ?? "",
    slug,
    iconUrl: asHttpUrl(forum.groupIcon),
    memberCount: asCount(forum.memberCount),
    topicCount: asCount(forum.topicCount),
    lastActivityAt: forum.lastActivityAt?.trim() || null,
    lastMessagePreview: toForumPlainText(forum.lastMessagePreview) || null,
    type: forum.type?.trim() || null,
    isMember: forum.isMember === true,
    isFeatured: forum.isFeatured === true,
    createdBy: mapCreator(forum.createdByUser),
  };
}

export function mapDoubtForums(
  items: DoubtForumApi[] | null | undefined
): DoubtForumViewModel[] {
  if (!items?.length) return [];

  return items
    .map(mapDoubtForum)
    .filter((item): item is DoubtForumViewModel => item !== null);
}

export function mapDoubtForumList(
  data: DoubtForumListApi | null | undefined
): DoubtForumListViewModel | null {
  if (!data) return null;

  const items = mapDoubtForums(data.items);
  const page = data.pagination?.page ?? 1;
  const limit = data.pagination?.limit ?? 20;
  const total = data.pagination?.total ?? items.length;
  const totalPages = data.pagination?.totalPages ?? (items.length ? 1 : 0);

  return {
    items,
    rail: mapForumRailTopics(data),
    page,
    limit,
    total,
    totalPages,
  };
}

export function mapForumTopic(
  topic: ForumTopicApi,
  fallbackGroupId?: number
): ForumTopicViewModel | null {
  if (!Number.isFinite(topic.id)) return null;

  const title =
    toForumPlainText(topic.title) ||
    toForumPlainText(topic.seoTitle) ||
    "Untitled question";
  const rawContent = topic.content?.trim() || "";
  const excerpt =
    toForumPlainText(topic.content) ||
    toForumPlainText(topic.lastMessagePreview) ||
    toForumPlainText(topic.seoDescription);

  const groupId =
    typeof topic.groupId === "number" && Number.isFinite(topic.groupId)
      ? topic.groupId
      : fallbackGroupId ?? 0;

  const replyCount = asNonNegativeCount(
    topic.replyCount ?? topic.messageCount
  );

  return {
    id: topic.id,
    groupId,
    title,
    slug: topic.slug?.trim() || String(topic.id),
    content: rawContent,
    excerpt,
    seoTitle: toForumPlainText(topic.seoTitle) || null,
    seoDescription: toForumPlainText(topic.seoDescription) || null,
    replyCount,
    lastActivityAt: topic.lastActivityAt?.trim() || null,
    createdAt: topic.createdAt?.trim() || "",
    author: mapAuthor(topic.author, true),
    lastMessagePreview: toForumPlainText(topic.lastMessagePreview) || null,
    lastPost: mapLastPost(topic.lastMessage),
    likeCount: asOptionalCount(topic.reactionTypeCount?.like),
    viewCount: asOptionalCount(topic.viewCount),
    tags: mapForumTopicTags(topic.tags),
    isPinned: topic.isPinned === true,
  };
}

export function mapForumTopicTags(
  tags: ForumTopicTagApi[] | null | undefined
): ForumTopicTagViewModel[] {
  if (!Array.isArray(tags)) return [];
  const seen = new Set<number>();
  const mapped: ForumTopicTagViewModel[] = [];
  for (const tag of tags) {
    const id = tag?.id;
    const name = tag?.name?.trim() ?? "";
    if (typeof id !== "number" || !Number.isFinite(id) || !name || seen.has(id)) {
      continue;
    }
    seen.add(id);
    mapped.push({ id, name });
  }
  return mapped;
}

/** Topic detail: the topic plus its rail lists. */
export function mapForumTopicDetail(
  topic: ForumTopicApi,
  fallbackGroupId?: number
): ForumTopicViewModel | null {
  const mapped = mapForumTopic(topic, fallbackGroupId);
  return mapped ? { ...mapped, rail: mapForumRailTopics(topic) } : null;
}

export function mapForumTopics(
  items: ForumTopicApi[] | null | undefined,
  fallbackGroupId?: number
): ForumTopicViewModel[] {
  if (!items?.length) return [];

  return items
    .map((item) => mapForumTopic(item, fallbackGroupId))
    .filter((item): item is ForumTopicViewModel => item !== null);
}

export function mapForumTopicList(
  data: ForumTopicListApi | null | undefined,
  fallbackGroupId?: number
): ForumTopicListViewModel | null {
  if (!data) return null;

  const items = mapForumTopics(data.items, fallbackGroupId);
  const page = data.pagination?.page ?? 1;
  const limit = data.pagination?.limit ?? 20;
  const total = data.pagination?.total ?? items.length;
  const totalPages = data.pagination?.totalPages ?? (items.length ? 1 : 0);

  return {
    items,
    page,
    limit,
    total,
    totalPages,
  };
}

function isImageMime(mimeType: string, fileName: string, filePath: string): boolean {
  if (mimeType.startsWith("image/")) return true;
  return /\.(png|jpe?g|gif|webp|svg|bmp|avif)($|\?)/i.test(fileName || filePath);
}

export function mapForumMessageAttachment(
  attachment: ForumMessageAttachmentApi
): ForumMessageAttachmentViewModel | null {
  const filePath = asHttpUrl(attachment.filePath);
  if (!filePath) return null;

  const fileName =
    attachment.fileName?.trim() ||
    filePath.split("/").pop()?.split("?")[0] ||
    "Attachment";
  const mimeType = attachment.mimeType?.trim() || "application/octet-stream";
  const id =
    typeof attachment.id === "number" && Number.isFinite(attachment.id)
      ? attachment.id
      : Number.NaN;

  const isVideo = isForumVideoAttachment(mimeType, fileName, filePath);

  return {
    id: Number.isFinite(id) ? id : filePath.length,
    filePath,
    fileName,
    mimeType,
    isImage: !isVideo && isImageMime(mimeType, fileName, filePath),
    isVideo,
  };
}

export function mapMyReaction(
  value: string | null | undefined
): ForumReactionType | null {
  const key = value?.trim().toLowerCase() ?? "";
  if (key === "like" || key === "dislike") return key;
  return null;
}

/** Map new `reactionCounts` array. Falls back to old `reactionTypeCount` for compat. */
export function mapReactionCounts(
  counts: ReactionCountItem[] | null | undefined,
  legacyLikeDislike?: { like?: number | null; dislike?: number | null } | null
): ReactionCountItem[] {
  if (Array.isArray(counts) && counts.length > 0) {
    return counts
      .filter(
        (item) =>
          typeof item.reactionTypeId === "number" &&
          typeof item.count === "number" &&
          item.count > 0
      )
      .map((item) => ({
        reactionTypeId: item.reactionTypeId,
        name: (item.name ?? "").trim(),
        emoji: (item.emoji ?? "").trim(),
        count: Math.max(0, item.count),
      }));
  }
  // Backward compat: convert old like/dislike counts
  if (legacyLikeDislike) {
    const result: ReactionCountItem[] = [];
    const like = asNonNegativeCount(legacyLikeDislike.like);
    const dislike = asNonNegativeCount(legacyLikeDislike.dislike);
    if (like > 0) result.push({ reactionTypeId: 1, name: "Like", emoji: "👍", count: like });
    if (dislike > 0) result.push({ reactionTypeId: 2, name: "Dislike", emoji: "👎", count: dislike });
    return result;
  }
  return [];
}

/** Derive `myReactionTypeId` from new field or old `myReaction` string. */
export function mapMyReactionTypeId(
  newId: number | null | undefined,
  legacyReaction: string | null | undefined
): number | null {
  if (typeof newId === "number" && Number.isFinite(newId) && newId > 0) return newId;
  const key = legacyReaction?.trim().toLowerCase() ?? "";
  if (key === "like") return 1;
  if (key === "dislike") return 2;
  return null;
}

/** Map the picker list from `GET api/app/group-reactions`. */
export function mapReactionMasterList(
  items: unknown
): ReactionMasterItem[] {
  if (!Array.isArray(items)) return [];
  return (items as ReactionMasterItem[])
    .filter(
      (item) =>
        typeof item?.id === "number" &&
        typeof item?.emoji === "string" &&
        item.emoji.trim()
    )
    .map((item) => ({
      id: item.id,
      name: (item.name ?? "").trim(),
      emoji: item.emoji.trim(),
    }));
}

function asPositiveId(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;
}

/** `message.poll` → view model; null for normal messages or a broken poll. */
export function mapForumPoll(poll: GroupPollApi | null | undefined): ForumPollViewModel | null {
  const id = asPositiveId(poll?.id);
  if (!poll || !id) return null;
  const options = (poll.options ?? [])
    .map((option, index) => ({
      id: asPositiveId(option.id) ?? 0,
      text: option.text?.trim() || "",
      position: typeof option.position === "number" ? option.position : index + 1,
      voteCount: asNonNegativeCount(option.voteCount),
      votedByMe: option.votedByMe === true,
    }))
    .filter((option) => option.id > 0 && option.text)
    .sort((a, b) => a.position - b.position)
    .map(({ position: _position, ...option }) => {
      void _position;
      return option;
    });
  if (options.length < 2) return null;
  return {
    id,
    allowMultiple: poll.allowMultiple === true,
    totalVoters: asNonNegativeCount(poll.totalVoters),
    options,
  };
}

export function mapEventResponse(value: string | null | undefined): ForumEventResponse | null {
  const key = value?.trim().toLowerCase().replace(/[s-]+/g, "_") ?? "";
  if (key === "going" || key === "maybe" || key === "not_going") return key;
  if (key === "notgoing") return "not_going";
  return null;
}

/** `message.event` → view model; null for normal messages or a broken event. */
export function mapForumEvent(event: GroupEventApi | null | undefined): ForumEventViewModel | null {
  const id = asPositiveId(event?.id);
  const startAt = event?.startAt?.trim() ?? "";
  if (!event || !id || !startAt || Number.isNaN(Date.parse(startAt))) return null;
  const endAt = event.endAt?.trim() || null;
  return {
    id,
    description: event.description?.trim() || null,
    startAt,
    endAt: endAt && !Number.isNaN(Date.parse(endAt)) ? endAt : null,
    location: event.location?.trim() || null,
    meetingLink: asHttpUrl(event.meetingLink),
    status: event.status?.trim().toLowerCase() === "cancelled" || event.cancelledAt ? "cancelled" : "scheduled",
    cancelledAt: event.cancelledAt?.trim() || null,
    counts: {
      going: asNonNegativeCount(event.counts?.going),
      maybe: asNonNegativeCount(event.counts?.maybe),
      notGoing: asNonNegativeCount(event.counts?.notGoing),
    },
    myResponse: mapEventResponse(event.myResponse),
    updatedAt: event.updatedAt?.trim() || null,
  };
}

/** `upcomingEvents` on the group detail (soonest first). */
export function mapUpcomingEvents(
  items: GroupUpcomingEventApi[] | null | undefined
): GroupUpcomingEventViewModel[] {
  return (items ?? [])
    .map((item) => {
      const event = mapForumEvent(item);
      const messageId = asPositiveId(item.messageId);
      const title = item.title?.trim() || "";
      return event && messageId && title ? { ...event, messageId, title } : null;
    })
    .filter((item): item is GroupUpcomingEventViewModel => item !== null && item.status !== "cancelled")
    .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));
}

/** `GET api/app/report-reasons` → dropdown options (list or `{ items }`). */
export function mapReportReasons(data: unknown): ReportReasonViewModel[] {
  const list = Array.isArray(data)
    ? data
    : Array.isArray((data as { items?: unknown })?.items)
      ? (data as { items: unknown[] }).items
      : Array.isArray((data as { reasons?: unknown })?.reasons)
        ? (data as { reasons: unknown[] }).reasons
        : [];
  return (list as ReportReasonApi[])
    .filter((item) => item && item.isActive !== false)
    .map((item) => ({
      id: asPositiveId(item.id) ?? 0,
      label: (item.reason ?? item.name ?? item.title ?? item.label ?? "").trim(),
      description: item.description?.trim() || null,
    }))
    .filter((item) => item.id > 0 && item.label);
}

export function mapForumMessage(
  message: ForumMessageApi,
  /** Doubt-forum replies only: hide the author's name and photo. */
  anonymous = false
): ForumMessageViewModel | null {
  if (!Number.isFinite(message.id) || message.deletedAt) return null;

  const status = message.status?.trim().toLowerCase() || null;
  // Keep active + moderated in chat; hide other non-active statuses.
  if (status && status !== "active" && status !== "moderated") return null;

  const attachments = (message.attachments ?? [])
    .map(mapForumMessageAttachment)
    .filter((item): item is ForumMessageAttachmentViewModel => item !== null);

  const reactionCounts = mapReactionCounts(
    message.reactionCounts,
    message.reactionTypeCount
  );
  const myReactionTypeId = mapMyReactionTypeId(
    message.myReactionTypeId,
    message.myReaction
  );
  // Compat: derive old like/dislike from new counts
  const likeEntry = reactionCounts.find(
    (r) => r.name.toLowerCase() === "like" || r.reactionTypeId === 1
  );
  const dislikeEntry = reactionCounts.find(
    (r) => r.name.toLowerCase() === "dislike" || r.reactionTypeId === 2
  );

  return {
    id: message.id,
    content: message.content?.trim() ?? "",
    createdAt: message.createdAt?.trim() || "",
    editedAt: message.editedAt?.trim() || null,
    author: mapAuthor(message.user, anonymous),
    reactionCounts,
    myReactionTypeId,
    likeCount: likeEntry?.count ?? 0,
    dislikeCount: dislikeEntry?.count ?? 0,
    myReaction: mapMyReaction(message.myReaction),
    attachments,
    status,
    parentMessageId:
      typeof message.parentMessageId === "number" &&
      Number.isFinite(message.parentMessageId)
        ? message.parentMessageId
        : null,
    replyCount: asNonNegativeCount(message.replyCount),
    poll: mapForumPoll(message.poll),
    event: mapForumEvent(message.event),
  };
}

export function mapForumMessageReactionResult(
  data: ForumMessageReactionResultApi | null | undefined,
  anonymous = false
): ForumMessageReactionResultViewModel | null {
  if (!data?.message) return null;
  const message = mapForumMessage(data.message, anonymous);
  if (!message) return null;
  return {
    action: data.action?.trim() || "",
    message,
  };
}


export function mapForumMessages(
  items: ForumMessageApi[] | null | undefined,
  anonymous = false
): ForumMessageViewModel[] {
  if (!items?.length) return [];

  return items
    .map((item) => mapForumMessage(item, anonymous))
    .filter((item): item is ForumMessageViewModel => item !== null);
}

export function mapForumMessageList(
  data: ForumMessageListApi | null | undefined,
  anonymous = false
): ForumMessageListViewModel | null {
  if (!data) return null;

  const items = mapForumMessages(data.items, anonymous);
  const page = data.pagination?.page ?? 1;
  const limit = data.pagination?.limit ?? 20;
  const total = data.pagination?.total ?? items.length;
  const totalPages = data.pagination?.totalPages ?? (items.length ? 1 : 0);

  return {
    items,
    page,
    limit,
    total,
    totalPages,
  };
}

function roleLabelFromApi(
  role: string | GroupMemberRoleApi | null | undefined
): string {
  if (!role) return "";
  if (typeof role === "string") return role.trim();
  return role.label?.trim() || role.name?.trim() || "";
}

function mapMemberRole(member: GroupMemberApi): string {
  const raw =
    roleLabelFromApi(member.role) ||
    member.roleName?.trim() ||
    member.memberRole?.trim() ||
    member.user?.userType?.trim() ||
    member.userType?.trim() ||
    "";
  if (!raw) return "Member";
  const key = raw.toLowerCase();
  if (key.includes("admin")) return "Admin";
  if (key.includes("mentor") || key.includes("teacher")) return "Mentor";
  if (key.includes("student")) return "Student";
  return raw;
}

export function mapGroupMember(
  member: GroupMemberApi
): GroupMemberViewModel | null {
  if (member.leftAt) return null;

  const user = member.user;
  const fullName =
    user?.fullName?.trim() || member.fullName?.trim() || "";
  if (!fullName) return null;

  const id =
    user?.id?.trim() ||
    member.userId?.trim() ||
    (member.id != null ? String(member.id) : "") ||
    fullName;

  return {
    id,
    fullName,
    role: mapMemberRole(member),
    profilePicturePath:
      asHttpUrl(user?.profilePicturePath) ||
      asHttpUrl(member.profilePicturePath),
  };
}

export function mapGroupMembers(
  items: GroupMemberApi[] | null | undefined
): GroupMemberViewModel[] {
  if (!items?.length) return [];
  return items
    .map(mapGroupMember)
    .filter((item): item is GroupMemberViewModel => item !== null);
}

export function mapGroupDetail(
  data: DoubtForumApi | null | undefined
): GroupDetailViewModel | null {
  const base = data ? mapDoubtForum(data) : null;
  if (!base) return null;

  const members = mapGroupMembers(data?.members);
  return {
    ...base,
    rail: mapForumRailTopics(data),
    memberCount: base.memberCount || members.length,
    members,
  };
}

const APP_GROUP_TYPES: readonly AppGroupType[] = [
  "doubt_forum",
  "group_chat",
  "broadcast_channel",
];

export function mapAppGroupType(value: string | null | undefined): AppGroupType | null {
  const key = value?.trim().toLowerCase() ?? "";
  return (APP_GROUP_TYPES as readonly string[]).includes(key)
    ? (key as AppGroupType)
    : null;
}

/**
 * Media permissions for the logged-in user. The API resolves `canSendImage` /
 * `canSendVideo` on the detail payload; when they are missing (older API) the
 * create-time defaults apply: images on, videos off.
 */
export function mapGroupMediaPermissions(
  data: Pick<DoubtForumApi, "canSendImage" | "canSendVideo"> | null | undefined
): GroupMediaPermissions {
  return {
    canSendImage: typeof data?.canSendImage === "boolean" ? data.canSendImage : true,
    canSendVideo: data?.canSendVideo === true,
  };
}

/** Study group / channel row. Unlike forums, archived groups stay visible (read-only). */
export function mapGroupSpace(group: DoubtForumApi): GroupSpaceViewModel | null {
  if (group.deletedAt) return null;
  const name = group.name?.trim() ?? "";
  if (!name || !Number.isFinite(group.id)) return null;

  return {
    id: group.id,
    name,
    description: group.description?.trim() ?? "",
    type: mapAppGroupType(group.type),
    iconUrl: asHttpUrl(group.groupIcon),
    memberCount: asCount(group.memberCount),
    topicCount: asCount(group.topicCount),
    createdAt: group.createdAt?.trim() || null,
    lastActivityAt: group.lastActivityAt?.trim() || null,
    lastMessagePreview: toForumPlainText(group.lastMessagePreview) || null,
    isArchived: group.isArchived === true,
    createdBy: mapCreator(group.createdByUser),
    ...mapGroupMediaPermissions(group),
  };
}

export function mapGroupSpaceList(
  data: DoubtForumListApi | null | undefined
): GroupSpaceListViewModel | null {
  if (!data) return null;

  const items = (data.items ?? [])
    .map((item) => mapGroupSpace(item))
    .filter((item): item is GroupSpaceViewModel => item !== null);

  return {
    items,
    page: data.pagination?.page ?? 1,
    limit: data.pagination?.limit ?? 20,
    total: data.pagination?.total ?? items.length,
    totalPages: data.pagination?.totalPages ?? (items.length ? 1 : 0),
  };
}

export function mapGroupSpaceDetail(
  data: DoubtForumApi | null | undefined
): GroupSpaceDetailViewModel | null {
  const base = data ? mapGroupSpace(data) : null;
  if (!base) return null;

  // Members carry no contact details (see GroupMemberViewModel).
  const members = mapGroupMembers(data?.members);
  return {
    ...base,
    memberCount: base.memberCount || members.length,
    members,
    upcomingEvents: mapUpcomingEvents(data?.upcomingEvents),
  };
}

export function mapGroupMembership(
  data: GroupMembershipApi | null | undefined
): GroupMembershipViewModel | null {
  const groupId = data?.groupId;
  if (typeof groupId !== "number" || !Number.isFinite(groupId) || groupId <= 0) {
    return null;
  }

  return {
    groupId,
    groupName: data?.groupName?.trim() || "Group",
    groupType: mapAppGroupType(data?.groupType),
    isArchived: data?.isArchived === true,
    isMember: data?.isMember === true,
  };
}
