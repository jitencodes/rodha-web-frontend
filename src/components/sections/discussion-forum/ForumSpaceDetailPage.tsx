import { notFound, redirect } from "next/navigation";

import { ForumErrorState } from "@/components/sections/discussion-forum/ForumErrorState";
import { ForumPageLayout } from "@/components/sections/discussion-forum/ForumPageLayout";
import { ForumSpaceChat } from "@/components/sections/discussion-forum/ForumSpaceChat";
import { ForumSpaceJoinCard } from "@/components/sections/discussion-forum/ForumSpaceJoinCard";
import {
  getGroupMembership,
  getGroupMessages,
  getGroupSpaceDetail,
} from "@/lib/api/modules/groups/service";
import type { AppGroupType } from "@/lib/api/modules/groups/types";
import { toForumPreviewAnswers } from "@/lib/api/modules/groups/ui";
import { getAccessToken, getSessionUser } from "@/lib/auth/server-session";
import { forumLoginHref, forumSpacePath, type ForumSpaceKind } from "@/lib/forum/paths";

const PAGE_SIZE = 30;

function groupTypeOf(kind: ForumSpaceKind): AppGroupType {
  return kind === "channel" ? "broadcast_channel" : "group_chat";
}

export function parseSpaceId(raw: string): number | null {
  const id = Number.parseInt(raw, 10);
  return Number.isFinite(id) && id > 0 && String(id) === raw.trim() ? id : null;
}

type ForumSpaceDetailPageProps = {
  kind: ForumSpaceKind;
  rawId: string;
};

/**
 * Study group chat / channel feed. Logged-in only. A non-member arriving from
 * an invite link sees a Join card; members get the chat with the newest page.
 */
export async function ForumSpaceDetailPage({ kind, rawId }: ForumSpaceDetailPageProps) {
  const groupId = parseSpaceId(rawId);
  if (!groupId) notFound();

  const path = forumSpacePath(kind, groupId);
  const [accessToken, sessionUser] = await Promise.all([getAccessToken(), getSessionUser()]);
  if (!accessToken) redirect(forumLoginHref(path));

  // Membership first: non-members never load messages.
  const membership = await getGroupMembership(groupId, accessToken);
  if (!membership) notFound();

  const expectedType = groupTypeOf(kind);
  if (membership.groupType && membership.groupType !== expectedType) {
    // Wrong section (e.g. a channel id under /study-groups): send to the right one.
    if (membership.groupType === "group_chat") redirect(forumSpacePath("study-group", groupId));
    if (membership.groupType === "broadcast_channel") redirect(forumSpacePath("channel", groupId));
    notFound();
  }

  if (!membership.isMember) {
    return (
      <ForumPageLayout wide>
        <ForumSpaceJoinCard
          groupId={groupId}
          groupName={membership.groupName}
          kind={kind}
          isArchived={membership.isArchived}
        />
      </ForumPageLayout>
    );
  }

  const [space, messages] = await Promise.all([
    getGroupSpaceDetail(groupId, accessToken, expectedType),
    getGroupMessages({ groupId, page: 1, limit: PAGE_SIZE, sortOrder: "desc", accessToken }),
  ]);

  if (!space) notFound();

  return (
    <ForumPageLayout wide className="md:pb-3">
      {messages ? (
        <ForumSpaceChat
          key={space.id}
          space={space}
          kind={kind}
          initialMessages={toForumPreviewAnswers(messages.items, 0)}
          initialTotalPages={messages.totalPages}
          pageSize={PAGE_SIZE}
          currentUserId={sessionUser?.id ?? null}
        />
      ) : (
        <ForumErrorState
          title="We couldn't load the messages"
          retryHref={path}
        />
      )}
    </ForumPageLayout>
  );
}
