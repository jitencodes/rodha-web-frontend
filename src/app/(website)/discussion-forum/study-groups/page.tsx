import type { Metadata } from "next";

import { ForumSpaceListPage } from "@/components/sections/discussion-forum/ForumSpaceListPage";
import { FORUM_STUDY_GROUPS_PATH } from "@/lib/forum/paths";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Study Groups — Rodha Forum",
  description: "Chat with your batchmates and mentors on Rodha.",
  path: FORUM_STUDY_GROUPS_PATH,
  noIndex: true,
});

type PageProps = {
  searchParams: Promise<{ page?: string; q?: string }>;
};

export default async function DiscussionForumStudyGroupsPage({ searchParams }: PageProps) {
  return <ForumSpaceListPage kind="study-group" searchParams={await searchParams} />;
}
