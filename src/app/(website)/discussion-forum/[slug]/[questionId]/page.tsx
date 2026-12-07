import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";

import { ForumPageLayout } from "@/components/sections/discussion-forum/ForumPageLayout";
import { ForumRightRail } from "@/components/sections/discussion-forum/ForumRightRail";
import { ForumTopicThread } from "@/components/sections/discussion-forum/ForumTopicThread";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import {
  getGroupMediaPermissions,
  getGroupTopic,
  getGroupTopicThread,
} from "@/lib/api/modules/groups/service";
import {
  toForumPreviewAnswers,
  toForumPreviewQuestion,
} from "@/lib/api/modules/groups/ui";
import { getAccessToken, getSessionUser } from "@/lib/auth/server-session";
import {
  FORUM_HOME_PATH,
  forumGroupAskPath,
  forumGroupPath,
  forumLoginHref,
  forumTopicPath,
} from "@/lib/forum/paths";
import { buildForumRail } from "@/lib/forum/rail";
import { forumTopicJsonLdScripts } from "@/lib/forum/seo-jsonld";
import { buildPageMetadata } from "@/lib/seo";

import { loadDoubtForum } from "../load-forum";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string; questionId: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug, questionId } = await params;
  const forum = await loadDoubtForum(slug);
  const topic = await getGroupTopic(forum.slug, questionId, forum.id);

  if (!topic) {
    return buildPageMetadata({
      title: `Discussion — ${forum.name}`,
      description: `Open discussion in ${forum.name} on the Rodha Discussion Forum.`,
      path: forumTopicPath(forum.slug, questionId),
      noIndex: true,
    });
  }

  const titleBase = topic.seoTitle || topic.title;
  return buildPageMetadata({
    title: `${titleBase} — ${forum.name}`,
    description:
      topic.seoDescription ||
      topic.excerpt ||
      `Join the discussion on “${topic.title}” in ${forum.name} on Rodha.`,
    path: forumTopicPath(forum.slug, topic.slug),
    type: "article",
    keywords: [forum.name, "Rodha forum", "exam doubt", topic.title],
  });
}

export default async function DiscussionForumTopicPage({ params }: PageProps) {
  const { slug, questionId } = await params;
  const forum = await loadDoubtForum(slug);
  const topicSlug = decodeURIComponent(questionId).trim();
  if (!topicSlug) notFound();

  const [accessToken, sessionUser] = await Promise.all([getAccessToken(), getSessionUser()]);

  const [topic, thread, media] = await Promise.all([
    getGroupTopic(forum.slug, topicSlug, forum.id),
    getGroupTopicThread({
      groupId: forum.id,
      groupSlug: forum.slug,
      topicSlug,
      page: 1,
      limit: 50,
      accessToken: accessToken ?? undefined,
    }),
    // canSendImage / canSendVideo are resolved per user, so only when logged in.
    accessToken ? getGroupMediaPermissions(forum.id, accessToken) : null,
  ]);

  if (!topic) notFound();

  const rail = await buildForumRail(
    topic.rail,
    [{ id: forum.id, name: forum.name, slug: forum.slug }],
    { excludeTopicId: topic.id }
  );

  // One URL per thread: numeric ids, old slugs or differently cased forum slugs
  // 308 to the canonical slug URL so Google does not index duplicates.
  const topicPath = forumTopicPath(forum.slug, topic.slug);
  if (decodeURIComponent(slug) !== forum.slug || topicSlug !== topic.slug) {
    permanentRedirect(topicPath);
  }

  const forumHref = forumGroupPath(forum.slug);
  const topLevelTotal = thread?.total ?? 0;
  const replies = thread?.items ?? [];
  const jsonLd = forumTopicJsonLdScripts({
    forumName: forum.name,
    forumSlug: forum.slug,
    forumHref,
    homeHref: FORUM_HOME_PATH,
    topic,
    replies,
  });

  return (
    <ForumPageLayout
      rightRail={
        <ForumRightRail rail={rail} group={{ slug: forum.slug }} />
      }
    >
      {jsonLd.map((schema, index) => (
        <script
          key={`forum-topic-jsonld-${index}`}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
      <Breadcrumb
        variant="light"
        className="mb-3 py-0 md:py-0"
        items={[
          { label: "Forum Home", href: FORUM_HOME_PATH },
          { label: forum.name, href: forumHref },
          { label: topic.title },
        ]}
      />
      <ForumTopicThread
        topic={toForumPreviewQuestion(topic)}
        initialPosts={toForumPreviewAnswers(replies, topic.id)}
        totalTopLevel={topLevelTotal}
        groupId={forum.id}
        groupSlug={forum.slug}
        groupName={forum.name}
        canInteract={Boolean(accessToken)}
        currentUserId={sessionUser?.id ?? null}
        loginHref={forumLoginHref(topicPath)}
        signupHref="/signup"
        createTopicHref={forumGroupAskPath(forum.slug)}
        canSendImage={media?.canSendImage}
        canSendVideo={media?.canSendVideo}
      />
    </ForumPageLayout>
  );
}
