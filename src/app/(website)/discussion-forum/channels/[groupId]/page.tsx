import type { Metadata } from "next";

import { ForumSpaceDetailPage } from "@/components/sections/discussion-forum/ForumSpaceDetailPage";
import { buildPageMetadata } from "@/lib/seo";
import { FORUM_CHANNELS_PATH } from "@/lib/forum/paths";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ groupId: string }>;
};

/** Private chat: generic metadata (no group lookup) and never indexed. */
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { groupId } = await params;
  return buildPageMetadata({
    title: "Channels — Rodha Forum",
    description: "Announcements and updates from the Rodha team.",
    path: `${FORUM_CHANNELS_PATH}/${encodeURIComponent(groupId)}`,
    noIndex: true,
  });
}

export default async function DiscussionForumChannelsDetailPage({ params }: PageProps) {
  const { groupId } = await params;
  return <ForumSpaceDetailPage kind="channel" rawId={groupId} />;
}
