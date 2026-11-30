import type { Metadata } from "next";

import { ForumSpaceDetailPage } from "@/components/sections/discussion-forum/ForumSpaceDetailPage";
import { buildPageMetadata } from "@/lib/seo";
import { FORUM_STUDY_GROUPS_PATH } from "@/lib/forum/paths";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ groupId: string }>;
};

/** Private chat: generic metadata (no group lookup) and never indexed. */
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { groupId } = await params;
  return buildPageMetadata({
    title: "Study Groups — Rodha Forum",
    description: "Chat with your batchmates and mentors on Rodha.",
    path: `${FORUM_STUDY_GROUPS_PATH}/${encodeURIComponent(groupId)}`,
    noIndex: true,
  });
}

export default async function DiscussionForumStudyGroupsDetailPage({ params }: PageProps) {
  const { groupId } = await params;
  return <ForumSpaceDetailPage kind="study-group" rawId={groupId} />;
}
