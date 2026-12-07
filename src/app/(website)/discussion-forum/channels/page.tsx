import type { Metadata } from "next";

import { ForumSpaceListPage } from "@/components/sections/discussion-forum/ForumSpaceListPage";
import { FORUM_CHANNELS_PATH } from "@/lib/forum/paths";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Channels — Rodha Forum",
  description: "Announcements and updates from the Rodha team.",
  path: FORUM_CHANNELS_PATH,
  noIndex: true,
});

type PageProps = {
  searchParams: Promise<{ page?: string; q?: string }>;
};

export default async function DiscussionForumChannelsPage({ searchParams }: PageProps) {
  return <ForumSpaceListPage kind="channel" searchParams={await searchParams} />;
}
