import {
  apiDelete as clientDelete,
  apiGetOrNull as clientGetOrNull,
  apiPatch as clientPatch,
  apiPost as clientPost,
  apiPostFormData as clientPostFormData,
  type ApiGetOptions,
  type ApiMutateOptions,
} from "@/lib/api/client";
import { buildApiQuery } from "@/lib/api/query";

import {
  mapDoubtForum,
  mapDoubtForumList,
  mapForumMessage,
  mapForumMessageList,
  mapForumMessageReactionResult,
  mapReactionMasterList,
  mapReportReasons,
  mapGroupDetail,
  mapGroupMediaPermissions,
  mapGroupMembership,
  mapGroupSpaceDetail,
  mapGroupSpaceList,
  mapForumTopic,
  mapForumTopicDetail,
  mapForumTopicList,
  mapForumTopicTags,
} from "./mapper";
import type {
  AppGroupType,
  GetGroupMessagesParams,
  GetGroupSpacesParams,
  GroupJoinApi,
  GroupMediaPermissions,
  GroupMembershipApi,
  GroupMembershipViewModel,
  GroupSpaceDetailViewModel,
  GroupSpaceListViewModel,
  DoubtForumApi,
  DoubtForumListApi,
  DoubtForumListViewModel,
  DoubtForumViewModel,
  ForumMessageApi,
  ForumMessageListApi,
  ForumMessageListViewModel,
  ForumMessageReactionResultApi,
  ForumMessageReactionResultViewModel,
  ForumMessageViewModel,
  ForumTopicApi,
  ForumTopicListApi,
  ForumTopicListViewModel,
  ForumTopicTagViewModel,
  ForumTopicViewModel,
  ForumTagListApi,
  CreateForumTopicParams,
  GetDoubtForumsParams,
  GetForumMessagesParams,
  GetForumTopicsParams,
  PostForumMessageParams,
  ReactToForumMessageParams,
  ReactionMasterItem,
  UpdateForumMessageParams,
  ForumEventResponse,
  ReportReasonViewModel,
} from "./types";

/**
 * Every discussion-module call identifies as `x-source: web`. The API uses it
 * to add website-only fields (e.g. `latest_topics` / `trending_topics`).
 */
const DISCUSSION_SOURCE_HEADERS = { "x-source": "web" } as const;

function withSource<T extends { headers?: Record<string, string> }>(options?: T): T {
  return {
    ...(options ?? ({} as T)),
    headers: { ...options?.headers, ...DISCUSSION_SOURCE_HEADERS },
  };
}

function apiGetOrNull<T>(path: string, options?: ApiGetOptions) {
  return clientGetOrNull<T>(path, withSource(options));
}
function apiPost<TResponse, TBody>(path: string, body: TBody, options?: ApiMutateOptions) {
  return clientPost<TResponse, TBody>(path, body, withSource(options));
}
function apiPatch<TResponse, TBody>(path: string, body: TBody, options?: ApiMutateOptions) {
  return clientPatch<TResponse, TBody>(path, body, withSource(options));
}
function apiDelete<TResponse>(path: string, options?: ApiMutateOptions) {
  return clientDelete<TResponse>(path, withSource(options));
}
function apiPostFormData<TResponse>(path: string, form: FormData, options?: ApiMutateOptions) {
  return clientPostFormData<TResponse>(path, form, withSource(options));
}

const PATH = "api/app/groups";
/** Public forum type. Study groups and channels are logged-in only. */
const GROUP_TYPE = "doubt_forum";
const LOOKUP_PAGE_SIZE = 20;
const LOOKUP_MAX_PAGES = 10;

function groupRefPath(groupRef: number | string): string | null {
  const ref = String(groupRef).trim();
  if (!ref) return null;
  return `${PATH}/${encodeURIComponent(ref)}`;
}

/**
 * Logged-in study groups (`group_chat`) or channels (`broadcast_channel`).
 * The API returns only the groups the user is a member of.
 */
export async function getGroupSpaces(
  groupType: Exclude<AppGroupType, "doubt_forum">,
  params: GetGroupSpacesParams
): Promise<GroupSpaceListViewModel | null> {
  if (!params.accessToken.trim()) return null;

  const query = buildApiQuery({
    page: params.page ?? 1,
    limit: params.limit ?? LOOKUP_PAGE_SIZE,
    group_type: groupType,
    search: params.search?.trim(),
    sort_by: params.sortBy,
    sort_order: params.sortOrder,
  });

  const data = await apiGetOrNull<DoubtForumListApi>(`${PATH}${query}`, {
    accessToken: params.accessToken,
    cache: "no-store",
  });
  return mapGroupSpaceList(data);
}

/**
 * Study group / channel detail with members and media permissions.
 * Returns null when the group is missing, private to the viewer (API 404) or
 * of another type than `expectedType`.
 */
export async function getGroupSpaceDetail(
  groupRef: number | string,
  accessToken: string,
  expectedType?: AppGroupType
): Promise<GroupSpaceDetailViewModel | null> {
  const path = groupRefPath(groupRef);
  if (!path || !accessToken.trim()) return null;

  const data = await apiGetOrNull<DoubtForumApi>(path, {
    accessToken,
    cache: "no-store",
  });
  const mapped = mapGroupSpaceDetail(data);
  if (!mapped) return null;
  if (expectedType && mapped.type && mapped.type !== expectedType) return null;
  return mapped;
}

/**
 * `canSendImage` / `canSendVideo` for the logged-in user in any group
 * (used by forum topic replies). Defaults apply when the call fails.
 */
export async function getGroupMediaPermissions(
  groupRef: number | string,
  accessToken: string
): Promise<GroupMediaPermissions> {
  const path = groupRefPath(groupRef);
  if (!path || !accessToken.trim()) return mapGroupMediaPermissions(null);

  const data = await apiGetOrNull<DoubtForumApi>(path, {
    accessToken,
    cache: "no-store",
  });
  return mapGroupMediaPermissions(data);
}

/** Invite-link gate: `GET api/app/groups/:groupRef/membership`. */
export async function getGroupMembership(
  groupRef: number | string,
  accessToken: string
): Promise<GroupMembershipViewModel | null> {
  const path = groupRefPath(groupRef);
  if (!path || !accessToken.trim()) return null;

  const data = await apiGetOrNull<GroupMembershipApi>(`${path}/membership`, {
    accessToken,
    cache: "no-store",
  });
  return mapGroupMembership(data);
}

/** Self-join from an invite link. Idempotent when already a member. */
export async function joinGroup(
  groupId: number,
  accessToken: string
): Promise<{ alreadyMember: boolean }> {
  if (!accessToken.trim()) throw new Error("Not authenticated");
  if (!Number.isFinite(groupId) || groupId <= 0) throw new Error("Invalid group");

  const data = await apiPost<GroupJoinApi, Record<string, never>>(
    `${PATH}/${groupId}/join`,
    {},
    { accessToken }
  );
  return { alreadyMember: data?.alreadyMember === true };
}

/** Update the member's `lastReadAt`. */
export async function markGroupRead(
  groupId: number,
  accessToken: string
): Promise<void> {
  if (!accessToken.trim()) throw new Error("Not authenticated");
  if (!Number.isFinite(groupId) || groupId <= 0) throw new Error("Invalid group");

  await apiPost<unknown, Record<string, never>>(
    `${PATH}/${groupId}/read`,
    {},
    { accessToken }
  );
}

/**
 * Study group / channel messages (`group_id` only). Page 1 with
 * `sortOrder: "desc"` is the newest page; callers reverse it for display.
 */
export async function getGroupMessages(
  params: GetGroupMessagesParams
): Promise<ForumMessageListViewModel | null> {
  const groupId = params.groupId;
  if (!Number.isFinite(groupId) || groupId <= 0) return null;
  if (!params.accessToken.trim()) return null;

  const query = buildApiQuery({
    group_id: groupId,
    sort_order: params.sortOrder ?? "desc",
    page: params.page ?? 1,
    limit: params.limit ?? 30,
  });

  const data = await apiGetOrNull<ForumMessageListApi>(`${PATH}/messages${query}`, {
    cache: "no-store",
    accessToken: params.accessToken,
  });
  return mapForumMessageList(data);
}

export async function getDoubtForums(
  params: GetDoubtForumsParams = {}
): Promise<DoubtForumListViewModel | null> {
  const query = buildApiQuery({
    page: params.page ?? 1,
    limit: params.limit ?? LOOKUP_PAGE_SIZE,
    group_type: GROUP_TYPE,
    search: params.search?.trim(),
    sort_by: params.sortBy,
    sort_order: params.sortOrder,
  });

  const data = await apiGetOrNull<DoubtForumListApi>(`${PATH}${query}`);
  return mapDoubtForumList(data);
}

export async function getDoubtForumBySlug(
  slug: string
): Promise<DoubtForumViewModel | null> {
  const normalized = decodeURIComponent(slug).trim().toLowerCase();
  if (!normalized) return null;

  // `GET api/app/groups/:groupRef` accepts the seoSlug directly.
  const detail = await apiGetOrNull<DoubtForumApi>(
    `${PATH}/${encodeURIComponent(normalized)}`
  );
  const mappedDetail = detail ? mapGroupDetail(detail) : null;
  if (mappedDetail && (!mappedDetail.type || mappedDetail.type === GROUP_TYPE)) {
    // Drop `members` — the forum UI never shows them (and they carry PII).
    const { members: _members, ...forum } = mappedDetail;
    void _members;
    return forum;
  }

  for (let page = 1; page <= LOOKUP_MAX_PAGES; page += 1) {
    const list = await getDoubtForums({ page, limit: LOOKUP_PAGE_SIZE });
    if (!list) return null;

    const match = list.items.find(
      (item) =>
        item.slug.toLowerCase() === normalized || String(item.id) === normalized
    );
    if (match) return match;
    if (page >= list.totalPages) break;
  }

  return null;
}

/**
 * Name + slug of one doubt forum by id (links for cross-forum rail topics).
 * Null when it is missing, archived or not a doubt forum.
 */
export async function getDoubtForumRef(
  groupId: number
): Promise<{ id: number; name: string; slug: string } | null> {
  const path = groupRefPath(groupId);
  if (!path) return null;
  const data = await apiGetOrNull<DoubtForumApi>(path);
  const forum = data ? mapDoubtForum(data) : null;
  if (!forum || (forum.type && forum.type !== GROUP_TYPE)) return null;
  return { id: forum.id, name: forum.name, slug: forum.slug };
}

export async function getGroupTopics(
  groupId: number,
  params: GetForumTopicsParams = {}
): Promise<ForumTopicListViewModel | null> {
  if (!Number.isFinite(groupId) || groupId <= 0) return null;

  const query = buildApiQuery({
    page: params.page ?? 1,
    limit: params.limit ?? 20,
    search: params.search?.trim(),
    sort_by: params.sortBy,
    sort_order: params.sortOrder,
  });

  const data = await apiGetOrNull<ForumTopicListApi>(
    `${PATH}/${groupId}/topics${query}`,
    params.fresh ? { cache: "no-store" } : undefined
  );

  return mapForumTopicList(data, groupId);
}

/** Active tags mapped to one doubt forum (topic form picker). */
export async function getForumTags(
  groupRef: number | string,
  accessToken?: string
): Promise<ForumTopicTagViewModel[]> {
  const path = groupRefPath(groupRef);
  if (!path) return [];

  const data = await apiGetOrNull<ForumTagListApi>(`${path}/tags`, {
    cache: "no-store",
    accessToken: accessToken?.trim() || undefined,
  });
  return mapForumTopicTags(data?.items);
}

/** Create a question/topic. Requires Bearer token. JSON `{ title, content, tags? }`. */
export async function createGroupTopic(
  accessToken: string,
  params: CreateForumTopicParams
): Promise<ForumTopicViewModel> {
  const groupId = params.groupId;
  const title = params.title.trim();
  const content = params.content.trim();

  if (!accessToken.trim()) {
    throw new Error("Not authenticated");
  }
  if (!Number.isFinite(groupId) || groupId <= 0) {
    throw new Error("Invalid group");
  }
  if (!title) {
    throw new Error("Title is required.");
  }
  if (!content) {
    throw new Error("Write some details before posting.");
  }

  const tags = [
    ...new Set(
      (params.tagIds ?? []).filter((id) => Number.isInteger(id) && id > 0)
    ),
  ];

  const data = await apiPost<
    ForumTopicApi,
    { title: string; content: string; tags?: number[] }
  >(
    `${PATH}/${groupId}/topics`,
    tags.length ? { title, content, tags } : { title, content },
    { accessToken }
  );

  const mapped = mapForumTopic(data, groupId);
  if (!mapped) {
    throw new Error("Topic created but could not be mapped");
  }
  return mapped;
}

/** Question body only. Answers stay on `getGroupTopicMessages`. */
export async function getGroupTopic(
  groupSlug: string,
  topicSlug: string,
  fallbackGroupId?: number
): Promise<ForumTopicViewModel | null> {
  const group = decodeURIComponent(groupSlug).trim();
  const topic = decodeURIComponent(topicSlug).trim();
  if (!group || !topic) return null;

  const data = await apiGetOrNull<ForumTopicApi>(
    `${PATH}/${encodeURIComponent(group)}/topics/${encodeURIComponent(topic)}`,
    { cache: "no-store" }
  );

  if (!data) return null;
  return mapForumTopicDetail(data, fallbackGroupId);
}

/** Answers list for a question. Uses group_id + group_slug + topic_slug. */
export async function getGroupTopicMessages(
  params: GetForumMessagesParams
): Promise<ForumMessageListViewModel | null> {
  const groupId = params.groupId;
  const groupSlug = decodeURIComponent(params.groupSlug).trim();
  const topicSlug = decodeURIComponent(params.topicSlug).trim();

  if (!Number.isFinite(groupId) || groupId <= 0 || !groupSlug || !topicSlug) {
    return null;
  }

  const query = buildApiQuery({
    group_id: groupId,
    group_slug: groupSlug,
    topic_slug: topicSlug,
    parent_message_id:
      typeof params.parentMessageId === "number" && params.parentMessageId > 0
        ? params.parentMessageId
        : undefined,
    sort_order: params.sortOrder,
    page: params.page ?? 1,
    limit: params.limit ?? 50,
  });

  // Answers change often — never serve a cached list after post/edit.
  const data = await apiGetOrNull<ForumMessageListApi>(
    `${PATH}/messages${query}`,
    {
      cache: "no-store",
      accessToken: params.accessToken,
    }
  );

  // Forum replies only: keep real names out of the browser.
  return mapForumMessageList(data, true);
}

/**
 * Topic thread for the detail page: top-level posts (oldest first) plus the
 * direct replies of every post that has `replyCount > 0`. Deeper levels are
 * loaded on demand via `parent_message_id`. Returned flat; the UI nests by
 * `parentMessageId`.
 */
export async function getGroupTopicThread(
  params: Omit<GetForumMessagesParams, "parentMessageId" | "sortOrder">
): Promise<ForumMessageListViewModel | null> {
  const topLevel = await getGroupTopicMessages({ ...params, sortOrder: "asc" });
  if (!topLevel) return null;

  const withReplies = topLevel.items.filter((item) => item.replyCount > 0);
  const replyLists = await Promise.all(
    withReplies.map((item) =>
      getGroupTopicMessages({
        ...params,
        page: 1,
        limit: 50,
        parentMessageId: item.id,
        sortOrder: "asc",
      })
    )
  );

  return {
    ...topLevel,
    items: [
      ...topLevel.items,
      ...replyLists.flatMap((list) => list?.items ?? []),
    ],
  };
}

/**
 * Post a forum reply. Requires Bearer token. Multipart form-data:
 * `group_id` + `topic_slug` (+ optional `parent_message_id` / `files`).
 */
export async function postGroupMessage(
  accessToken: string,
  params: PostForumMessageParams
): Promise<ForumMessageViewModel> {
  const groupId = params.groupId;
  const topicSlug = params.topicSlug
    ? decodeURIComponent(params.topicSlug).trim()
    : "";
  const content = params.content.trim();

  if (!accessToken.trim()) {
    throw new Error("Not authenticated");
  }
  if (!Number.isFinite(groupId) || groupId <= 0) {
    throw new Error("Invalid group");
  }
  if (!content && !(params.files?.length)) {
    throw new Error("Write a message before posting.");
  }

  const form = new FormData();
  form.append("group_id", String(groupId));
  form.append("content", content || "");
  // Forum replies carry a topic (+ optional parent); study-group messages don't.
  if (topicSlug) {
    form.append("topic_slug", topicSlug);
    if (
      typeof params.parentMessageId === "number" &&
      Number.isFinite(params.parentMessageId) &&
      params.parentMessageId > 0
    ) {
      form.append("parent_message_id", String(params.parentMessageId));
    }
  }

  for (const file of params.files ?? []) {
    form.append("files", file, file.name);
  }

  const data = await apiPostFormData<ForumMessageApi>(
    `${PATH}/messages`,
    form,
    { accessToken }
  );

  const mapped = mapForumMessage(data, Boolean(topicSlug));
  if (!mapped) {
    throw new Error("Message created but could not be mapped");
  }
  return mapped;
}

/** Edit an answer/message by id. Requires Bearer token. JSON `{ content }`. */
export async function updateGroupMessage(
  accessToken: string,
  params: UpdateForumMessageParams,
  /** True for doubt-forum replies so the response stays anonymous. */
  anonymous = false
): Promise<ForumMessageViewModel> {
  const messageId = params.messageId;
  const content = params.content.trim();

  if (!accessToken.trim()) {
    throw new Error("Not authenticated");
  }
  if (!Number.isFinite(messageId) || messageId <= 0) {
    throw new Error("Invalid message id");
  }
  if (!content) {
    throw new Error("Write an answer before saving.");
  }

  const data = await apiPatch<ForumMessageApi, { content: string }>(
    `${PATH}/messages/${messageId}`,
    { content },
    { accessToken }
  );

  const mapped = mapForumMessage(data, anonymous);
  if (!mapped) {
    throw new Error("Message updated but could not be mapped");
  }
  return mapped;
}

/** Delete an answer/message by id. Requires Bearer token. */
export async function deleteGroupMessage(
  accessToken: string,
  messageId: number
): Promise<void> {
  if (!accessToken.trim()) {
    throw new Error("Not authenticated");
  }
  if (!Number.isFinite(messageId) || messageId <= 0) {
    throw new Error("Invalid message id");
  }

  await apiDelete<unknown>(`${PATH}/messages/${messageId}`, { accessToken });
}

/**
 * Active reaction picker for chats / forums.
 * `GET api/app/group-reactions`
 */
export async function getGroupReactions(
  accessToken: string
): Promise<ReactionMasterItem[] | null> {
  if (!accessToken.trim()) return null;
  const data = await apiGetOrNull<{ items?: unknown } | unknown[]>(
    "api/app/group-reactions",
    { accessToken, cache: "no-store" }
  );
  if (data == null) return null;
  const items = Array.isArray(data)
    ? data
    : Array.isArray((data as { items?: unknown }).items)
      ? (data as { items: unknown[] }).items
      : [];
  return mapReactionMasterList(items);
}

/**
 * Toggle a reaction on a message/answer (master-based).
 * Body `{ group_id, reaction_type_id }`.
 */
export async function reactToGroupMessage(
  accessToken: string,
  params: ReactToForumMessageParams,
  /** True for doubt-forum replies so the response stays anonymous. */
  anonymous = false
): Promise<ForumMessageReactionResultViewModel> {
  const messageId = params.messageId;
  const reactionTypeId = params.reactionTypeId;

  if (!accessToken.trim()) {
    throw new Error("Not authenticated");
  }
  if (!Number.isFinite(messageId) || messageId <= 0) {
    throw new Error("Invalid message id");
  }
  if (!Number.isFinite(reactionTypeId) || reactionTypeId <= 0) {
    throw new Error("Invalid reaction type");
  }

  const data = await apiPost<
    ForumMessageReactionResultApi,
    { group_id: number | string; reaction_type_id: number }
  >(
    `${PATH}/messages/${messageId}/reactions`,
    { group_id: params.groupId, reaction_type_id: reactionTypeId },
    { accessToken }
  );

  const mapped = mapForumMessageReactionResult(data, anonymous);
  if (!mapped) {
    throw new Error("Reaction updated but could not be mapped");
  }
  return mapped;
}

/**
 * Remove the current user's reaction.
 * `DELETE api/app/groups/messages/:messageId/reactions`
 * Body `{ group_id }`.
 */
export async function removeGroupMessageReaction(
  accessToken: string,
  messageId: number,
  groupId: number | string,
  /** True for doubt-forum replies so the response stays anonymous. */
  anonymous = false
): Promise<ForumMessageReactionResultViewModel> {
  if (!accessToken.trim()) {
    throw new Error("Not authenticated");
  }
  if (!Number.isFinite(messageId) || messageId <= 0) {
    throw new Error("Invalid message id");
  }

  const data = await apiDelete<
    ForumMessageReactionResultApi | ForumMessageApi | null
  >(`${PATH}/messages/${messageId}/reactions`, {
    accessToken,
    body: JSON.stringify({ group_id: groupId }),
  });

  if (data == null) {
    return { action: "removed", message: null };
  }

  const asResult = mapForumMessageReactionResult(
    data as ForumMessageReactionResultApi,
    anonymous
  );
  if (asResult) return asResult;

  const message = mapForumMessage(data as ForumMessageApi, anonymous);
  if (message) {
    return { action: "removed", message };
  }

  return { action: "removed", message: null };
}

function assertMessageCall(accessToken: string, messageId: number): void {
  if (!accessToken.trim()) throw new Error("Not authenticated");
  if (!Number.isFinite(messageId) || messageId <= 0) throw new Error("Invalid message id");
}

/** Vote responses are the message itself; tolerate a `{ message }` wrapper. */
function mapMessageResponse(data: unknown): ForumMessageViewModel | null {
  const raw =
    data && typeof data === "object" && "message" in data && (data as { message?: unknown }).message
      ? (data as { message: ForumMessageApi }).message
      : (data as ForumMessageApi | null);
  return raw && typeof raw.id === "number" ? mapForumMessage(raw) : null;
}

/**
 * Vote, change or remove a poll vote. `option_ids` = every option ticked
 * after the tap (`[]` removes the vote).
 * `POST api/app/groups/messages/:messageId/poll-vote`
 */
export async function voteGroupPoll(
  accessToken: string,
  messageId: number,
  optionIds: number[]
): Promise<ForumMessageViewModel | null> {
  assertMessageCall(accessToken, messageId);
  const data = await apiPost<unknown, { option_ids: number[] }>(
    `${PATH}/messages/${messageId}/poll-vote`,
    { option_ids: optionIds.filter((id) => Number.isFinite(id) && id > 0) },
    { accessToken }
  );
  return mapMessageResponse(data);
}

/**
 * Answer an event (`null` clears the answer).
 * `POST api/app/groups/messages/:messageId/event-response`
 */
export async function respondToGroupEvent(
  accessToken: string,
  messageId: number,
  response: ForumEventResponse | null
): Promise<ForumMessageViewModel | null> {
  assertMessageCall(accessToken, messageId);
  const data = await apiPost<unknown, { response: ForumEventResponse | null }>(
    `${PATH}/messages/${messageId}/event-response`,
    { response },
    { accessToken }
  );
  return mapMessageResponse(data);
}

/** Report reasons for the report dialog. `GET api/app/report-reasons` */
export async function getReportReasons(accessToken: string): Promise<ReportReasonViewModel[] | null> {
  const data = await apiGetOrNull<unknown>("api/app/report-reasons", { accessToken });
  return data == null ? null : mapReportReasons(data);
}

/**
 * Report a message (chat message, channel post or forum reply).
 * `POST api/app/groups/messages/:messageId/report`
 */
export async function reportGroupMessage(
  accessToken: string,
  messageId: number,
  reasonId: number,
  remark?: string
): Promise<void> {
  assertMessageCall(accessToken, messageId);
  if (!Number.isFinite(reasonId) || reasonId <= 0) throw new Error("Pick a reason");
  const body: { report_reason_id: number; remark?: string } = { report_reason_id: reasonId };
  const trimmed = remark?.trim();
  if (trimmed) body.remark = trimmed;
  await apiPost<unknown, typeof body>(`${PATH}/messages/${messageId}/report`, body, { accessToken });
}
