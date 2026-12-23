export interface DoubtForumUserApi {
  id?: string;
  fullName?: string | null;
  email?: string | null;
  profilePicturePath?: string | null;
  userType?: string | null;
}

/**
 * Website-only rail lists (`x-source: web`) on the doubt-forum list, group
 * detail and topic detail. Items are the same object as the topic listing.
 */
export interface ForumRailTopicsApi {
  latest_topics?: ForumTopicApi[] | null;
  trending_topics?: ForumTopicApi[] | null;
}

export interface DoubtForumApi extends ForumRailTopicsApi {
  id: number;
  name?: string | null;
  description?: string | null;
  type?: string | null;
  groupIcon?: string | null;
  seoSlug?: string | null;
  isArchived?: boolean | null;
  deletedAt?: string | null;
  lastActivityAt?: string | null;
  createdAt?: string | null;
  lastMessagePreview?: string | null;
  memberCount?: number | null;
  topicCount?: number | null;
  isMember?: boolean | null;
  /** 🆕 Proposed (docs/discussion-api-gaps.md): admin-pinned homepage group. */
  isFeatured?: boolean | null;
  createdByUser?: DoubtForumUserApi | null;
  /** Present on `GET api/app/groups/:id` detail. */
  members?: GroupMemberApi[] | null;
  /** Group chats: next events, soonest first (max 10). `[]` for channels / forums. */
  upcomingEvents?: GroupUpcomingEventApi[] | null;
  /** User types allowed to send images (`STUDENT` / `MENTOR`). Admin-managed. */
  imageAllowedFor?: string[] | null;
  /** User types allowed to send videos (`STUDENT` / `MENTOR`). Admin-managed. */
  videoAllowedFor?: string[] | null;
  /** Detail only: already resolved by the API for the logged-in user. */
  canSendImage?: boolean | null;
  /** Detail only: already resolved by the API for the logged-in user. */
  canSendVideo?: boolean | null;
}

/** App group types (`group_type` query on `GET api/app/groups`). */
export type AppGroupType = "doubt_forum" | "group_chat" | "broadcast_channel";

/** Media the logged-in user may attach in one group (`GET api/app/groups/:ref`). */
export interface GroupMediaPermissions {
  canSendImage: boolean;
  canSendVideo: boolean;
}

/** A study group (`group_chat`) or channel (`broadcast_channel`). */
export interface GroupSpaceViewModel extends GroupMediaPermissions {
  id: number;
  name: string;
  description: string;
  type: AppGroupType | null;
  iconUrl: string | null;
  memberCount: number;
  topicCount: number;
  createdAt: string | null;
  lastActivityAt: string | null;
  lastMessagePreview: string | null;
  isArchived: boolean;
  createdBy: DoubtForumCreatorViewModel | null;
}

export interface GroupSpaceDetailViewModel extends GroupSpaceViewModel {
  members: GroupMemberViewModel[];
  upcomingEvents: GroupUpcomingEventViewModel[];
}

export interface GroupSpaceListViewModel {
  items: GroupSpaceViewModel[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface GetGroupSpacesParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: DoubtForumSortBy;
  sortOrder?: "asc" | "desc";
  accessToken: string;
}

/** `GET api/app/groups/:groupRef/membership` */
export interface GroupMembershipApi {
  groupId?: number | null;
  groupName?: string | null;
  groupType?: string | null;
  isArchived?: boolean | null;
  isMember?: boolean | null;
}

export interface GroupMembershipViewModel {
  groupId: number;
  groupName: string;
  groupType: AppGroupType | null;
  isArchived: boolean;
  isMember: boolean;
}

/** `POST api/app/groups/:groupRef/join` */
export interface GroupJoinApi {
  alreadyMember?: boolean | null;
  groupId?: number | null;
  groupName?: string | null;
}

/** Study group / channel wall: `group_id` only, no topic. */
export interface GetGroupMessagesParams {
  groupId: number;
  page?: number;
  limit?: number;
  sortOrder?: "asc" | "desc";
  accessToken: string;
}

export interface DoubtForumListApi extends ForumRailTopicsApi {
  items?: DoubtForumApi[] | null;
  pagination?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  } | null;
}

export interface DoubtForumCreatorViewModel {
  id: string;
  fullName: string;
  role: string;
}

export interface DoubtForumViewModel {
  id: number;
  name: string;
  description: string;
  slug: string;
  iconUrl: string | null;
  memberCount: number;
  topicCount: number;
  lastActivityAt: string | null;
  lastMessagePreview: string | null;
  type: string | null;
  isMember: boolean;
  isFeatured: boolean;
  createdBy: DoubtForumCreatorViewModel | null;
  /** Group detail only: API-ranked Latest / Trending topics of this group. */
  rail?: ForumRailTopicsViewModel | null;
}

/** `latest_topics` / `trending_topics`, ranked by the API (never re-sorted). */
export interface ForumRailTopicsViewModel {
  latest: ForumTopicViewModel[];
  trending: ForumTopicViewModel[];
}

/** Detail payload from `GET api/app/groups/:id` (includes members). */
export interface GroupDetailViewModel extends DoubtForumViewModel {
  members: GroupMemberViewModel[];
}

export interface DoubtForumListViewModel {
  items: DoubtForumViewModel[];
  /** Cross-forum Latest / Trending topics (website source only). */
  rail: ForumRailTopicsViewModel | null;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/** `GET api/app/groups` — `sort_by` values accepted by the live API. */
export type DoubtForumSortBy =
  | "name"
  | "createdAt"
  | "updatedAt"
  | "lastActivityAt";

export interface GetDoubtForumsParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: DoubtForumSortBy;
  sortOrder?: "asc" | "desc";
}

export interface ForumTopicAuthorApi {
  id?: string;
  fullName?: string | null;
  profilePicturePath?: string | null;
  userType?: string | null;
}

export interface ForumTopicLastMessageApi {
  id?: number;
  content?: string | null;
  createdAt?: string | null;
  user?: ForumTopicAuthorApi | null;
  reactionCount?: number | null;
  attachmentCount?: number | null;
  directReplyCount?: number | null;
}

export interface ForumTopicApi extends ForumRailTopicsApi {
  id: number;
  groupId?: number | null;
  title?: string | null;
  slug?: string | null;
  content?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  seoSlug?: string | null;
  messageCount?: number | null;
  replyCount?: number | null;
  lastActivityAt?: string | null;
  lastMessageId?: number | null;
  lastMessagePreview?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  author?: ForumTopicAuthorApi | null;
  lastMessage?: ForumTopicLastMessageApi | null;
  /** 🆕 Proposed: topic-level likes (docs/discussion-api-gaps.md). */
  reactionTypeCount?: { like?: number | null; dislike?: number | null } | null;
  /** 🆕 Proposed: topic view counter. */
  viewCount?: number | null;
  /** Admin-defined forum tags (`[]` when none). */
  tags?: ForumTopicTagApi[] | null;
  /** One pinned topic per forum; returned first on page 1 of topic lists. */
  isPinned?: boolean | null;
}

export interface ForumTopicTagApi {
  id?: number | null;
  name?: string | null;
}

export interface ForumTopicTagViewModel {
  id: number;
  name: string;
}

/** `GET api/app/groups/:groupRef/tags` — active tags mapped to the forum. */
export interface ForumTagListApi {
  items?: ForumTopicTagApi[] | null;
}

export interface ForumTopicListApi {
  items?: ForumTopicApi[] | null;
  pagination?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  } | null;
}

/**
 * Doubt-forum topics anonymize names / photos (`lib/forum/anonymity.ts`);
 * `id` lets the UI show the viewer's own name. Study-group / channel authors
 * keep the real name and photo.
 */
export interface ForumTopicAuthorViewModel {
  id: string;
  fullName: string;
  profilePicturePath: string | null;
  /** `userType` (ADMIN / MENTOR / STUDENT) when the API sends it. */
  userType: string | null;
}

/** Latest reply on a topic (`lastMessage`). Drives the "Last post" column. */
export interface ForumTopicLastPostViewModel {
  authorId: string | null;
  /** Always "Anonymous"; the UI swaps in the viewer's own name via `authorId`. */
  authorName: string;
  createdAt: string;
}

export interface ForumTopicViewModel {
  id: number;
  groupId: number;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  /** CMS / API SEO title when set; falls back to `title` in meta. */
  seoTitle: string | null;
  /** CMS / API SEO description when set; falls back to `excerpt` in meta. */
  seoDescription: string | null;
  replyCount: number;
  lastActivityAt: string | null;
  createdAt: string;
  author: ForumTopicAuthorViewModel;
  lastMessagePreview: string | null;
  lastPost: ForumTopicLastPostViewModel | null;
  /** Null until the backend returns topic-level reactions. */
  likeCount: number | null;
  /** Null until the backend returns a view counter. */
  viewCount: number | null;
  tags: ForumTopicTagViewModel[];
  isPinned: boolean;
  /** Topic detail only: Latest / Trending topics for the rail. */
  rail?: ForumRailTopicsViewModel | null;
}

export interface ForumTopicListViewModel {
  items: ForumTopicViewModel[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/** `GET api/app/groups/:ref/topics` — `sort_by` values accepted by the live API. */
export type ForumTopicSortBy =
  | "lastActivityAt"
  | "createdAt"
  | "title"
  | "messageCount";

export interface GetForumTopicsParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: ForumTopicSortBy;
  sortOrder?: "asc" | "desc";
  /**
   * Skip the revalidate cache. Forum pages need it so pin / unpin and new
   * topics show at once, in step with the rail (which comes from another fetch).
   */
  fresh?: boolean;
}

export interface GetForumMessagesParams {
  groupId: number;
  groupSlug: string;
  topicSlug: string;
  /** Omit for top-level posts; set to load the direct replies of that message. */
  parentMessageId?: number | null;
  sortOrder?: "asc" | "desc";
  page?: number;
  limit?: number;
  accessToken?: string;
}

export interface GroupMemberUserApi {
  id?: string | null;
  fullName?: string | null;
  email?: string | null;
  profilePicturePath?: string | null;
  userType?: string | null;
  isActive?: boolean | null;
}

export interface GroupMemberRoleApi {
  id?: number | null;
  name?: string | null;
  label?: string | null;
}

export interface GroupMemberApi {
  id?: number | string | null;
  groupId?: number | null;
  userId?: string | null;
  role?: string | GroupMemberRoleApi | null;
  roleName?: string | null;
  memberRole?: string | null;
  userType?: string | null;
  email?: string | null;
  fullName?: string | null;
  profilePicturePath?: string | null;
  leftAt?: string | null;
  user?: GroupMemberUserApi | null;
}

/**
 * Member as shown on the website. Deliberately no email / mobile: member
 * contact details must never reach the browser.
 */
export interface GroupMemberViewModel {
  id: string;
  fullName: string;
  role: string;
  profilePicturePath: string | null;
}

export interface CreateForumTopicParams {
  groupId: number;
  title: string;
  content: string;
  /** Tag ids from `GET api/app/groups/:groupRef/tags`. */
  tagIds?: number[];
}

export interface PostForumMessageParams {
  groupId: number;
  /** Required for `doubt_forum`; omitted for study groups. */
  topicSlug?: string | null;
  content: string;
  /** Threaded reply target; omit for a top-level reply. */
  parentMessageId?: number | null;
  files?: File[];
}

export interface UpdateForumMessageParams {
  messageId: number;
  content: string;
}

/** @deprecated Old hardcoded reaction type. Use `reactionTypeId` from the master. */
export type ForumReactionType = "like" | "dislike";

/** Active reaction from `GET api/app/group-reactions`. */
export interface ReactionMasterItem {
  id: number;
  name: string;
  emoji: string;
}

export interface ReactToForumMessageParams {
  messageId: number;
  /** Reaction id from the master list (`GET api/app/group-reactions`). */
  reactionTypeId: number;
  /** Group id or slug — required by the API. */
  groupId: number | string;
}

export interface ForumMessageReactionResultApi {
  action?: string | null;
  reaction?: ForumMessageReactionApi | null;
  message?: ForumMessageApi | null;
}

export interface ForumMessageReactionResultViewModel {
  action: string;
  /** Null when DELETE returns no message payload — client clears reactions locally. */
  message: ForumMessageViewModel | null;
}

export interface ForumMessageAttachmentApi {
  id?: number | null;
  filePath?: string | null;
  fileName?: string | null;
  mimeType?: string | null;
  createdAt?: string | null;
}

export interface ForumMessageReactionApi {
  id?: number | null;
  reactionTypeId?: number | null;
  userId?: string | null;
  createdAt?: string | null;
  user?: ForumTopicAuthorApi | null;
  reactionType?: {
    id?: number | null;
    name?: string | null;
    emoji?: string | null;
    /** @deprecated Replaced by `name`. */
    key?: string | null;
    /** @deprecated Replaced by `name`. */
    label?: string | null;
  } | null;
}

/** Per-reaction count chip on a message. */
export interface ReactionCountItem {
  reactionTypeId: number;
  name: string;
  emoji: string;
  count: number;
}

// ── Polls & events (docs/FE_INTEGRATION_GROUP_POLLS.md / _EVENTS.md) ─────

export interface GroupPollOptionApi {
  id?: number | null;
  text?: string | null;
  position?: number | null;
  voteCount?: number | null;
  votedByMe?: boolean | null;
}

/** `message.poll`: the question is the message `content`. */
export interface GroupPollApi {
  id?: number | null;
  allowMultiple?: boolean | null;
  totalVoters?: number | null;
  options?: GroupPollOptionApi[] | null;
}

export interface GroupEventCountsApi {
  going?: number | null;
  maybe?: number | null;
  notGoing?: number | null;
}

/** `message.event`: the title is the message `content`. */
export interface GroupEventApi {
  id?: number | null;
  description?: string | null;
  startAt?: string | null;
  endAt?: string | null;
  location?: string | null;
  meetingLink?: string | null;
  status?: string | null;
  cancelledAt?: string | null;
  counts?: GroupEventCountsApi | null;
  myResponse?: string | null;
  updatedAt?: string | null;
}

export interface GroupUpcomingEventApi extends GroupEventApi {
  messageId?: number | null;
  title?: string | null;
}

export interface ForumPollOptionViewModel {
  id: number;
  text: string;
  voteCount: number;
  votedByMe: boolean;
}

export interface ForumPollViewModel {
  id: number;
  allowMultiple: boolean;
  totalVoters: number;
  options: ForumPollOptionViewModel[];
}

export type ForumEventResponse = "going" | "maybe" | "not_going";

export interface ForumEventViewModel {
  id: number;
  description: string | null;
  startAt: string;
  endAt: string | null;
  location: string | null;
  /** http(s) only. */
  meetingLink: string | null;
  status: "scheduled" | "cancelled";
  cancelledAt: string | null;
  counts: { going: number; maybe: number; notGoing: number };
  myResponse: ForumEventResponse | null;
  updatedAt: string | null;
}

export interface GroupUpcomingEventViewModel extends ForumEventViewModel {
  messageId: number;
  title: string;
}

/** `GET api/app/report-reasons` item (field names vary; mapped defensively). */
export interface ReportReasonApi {
  id?: number | null;
  reason?: string | null;
  name?: string | null;
  title?: string | null;
  label?: string | null;
  description?: string | null;
  isActive?: boolean | null;
}

export interface ReportReasonViewModel {
  id: number;
  label: string;
  description: string | null;
}

export interface ForumMessageApi {
  id: number;
  groupId?: number | null;
  groupTopicId?: number | null;
  parentMessageId?: number | null;
  content?: string | null;
  status?: string | null;
  editedAt?: string | null;
  deletedAt?: string | null;
  createdAt?: string | null;
  user?: ForumTopicAuthorApi | null;
  groupTopic?: {
    id?: number | null;
    title?: string | null;
    slug?: string | null;
  } | null;
  attachments?: ForumMessageAttachmentApi[] | null;
  /** @deprecated Old shape. Use `reactionCounts` instead. */
  reactionTypeCount?: {
    like?: number | null;
    dislike?: number | null;
  } | null;
  /** New master-based reaction counts (array of {reactionTypeId, name, emoji, count}). */
  reactionCounts?: ReactionCountItem[] | null;
  /** @deprecated Old shape. Use `myReactionTypeId` instead. */
  myReaction?: string | null;
  /** New: id of the reaction the current user placed (null = none). */
  myReactionTypeId?: number | null;
  reactions?: ForumMessageReactionApi[] | null;
  replyCount?: number | null;
  /** `null` for normal messages. */
  poll?: GroupPollApi | null;
  /** `null` for normal messages. */
  event?: GroupEventApi | null;
}

export interface ForumMessageListApi {
  items?: ForumMessageApi[] | null;
  pagination?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  } | null;
}

export interface ForumMessageAttachmentViewModel {
  id: number;
  filePath: string;
  fileName: string;
  mimeType: string;
  isImage: boolean;
  isVideo: boolean;
}

export interface ForumMessageViewModel {
  id: number;
  content: string;
  createdAt: string;
  editedAt: string | null;
  author: ForumTopicAuthorViewModel;
  /** Master-based reaction counts — chips under the message. */
  reactionCounts: ReactionCountItem[];
  /** Id of the reaction the logged-in user placed (null = none). */
  myReactionTypeId: number | null;
  /** @deprecated Compat — first entry with name "Like", or 0. */
  likeCount: number;
  /** @deprecated Compat — first entry with name "Dislike", or 0. */
  dislikeCount: number;
  /** @deprecated Use `myReactionTypeId`. */
  myReaction: ForumReactionType | null;
  attachments: ForumMessageAttachmentViewModel[];
  /** API status, e.g. active / moderated. */
  status: string | null;
  parentMessageId: number | null;
  replyCount: number;
  poll: ForumPollViewModel | null;
  event: ForumEventViewModel | null;
}

export interface ForumMessageListViewModel {
  items: ForumMessageViewModel[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
