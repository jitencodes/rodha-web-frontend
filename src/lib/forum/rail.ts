import { getDoubtForumRef } from "@/lib/api/modules/groups/service";
import type {
  ForumRailTopicsViewModel,
  ForumTopicViewModel,
} from "@/lib/api/modules/groups/types";

export const FORUM_RAIL_SIZE = 5;
/** Cap on extra group lookups for cross-forum rail topics. */
const MAX_REF_LOOKUPS = 10;

export type ForumRailGroupRef = { id: number; name: string; slug: string };

export type ForumRailItem = {
  topic: ForumTopicViewModel;
  groupName: string;
  groupSlug: string;
};

export type ForumRailData = {
  latest: ForumRailItem[];
  trending: ForumRailItem[];
};

/**
 * Right-rail Latest / Best Posts from the API's `latest_topics` /
 * `trending_topics` (sent with `x-source: web` on the forum list, group detail
 * and topic detail). Order is the API's. Topics only carry `groupId`, so each
 * is matched to a known forum for its link; unknown forums are looked up by id
 * and topics whose forum can't be resolved are dropped.
 */
export async function buildForumRail(
  rail: ForumRailTopicsViewModel | null | undefined,
  knownGroups: ForumRailGroupRef[],
  options: { excludeTopicId?: number } = {}
): Promise<ForumRailData> {
  if (!rail) return { latest: [], trending: [] };

  const keep = (topic: ForumTopicViewModel) => topic.id !== options.excludeTopicId;
  const latest = rail.latest.filter(keep).slice(0, FORUM_RAIL_SIZE);
  const trending = rail.trending.filter(keep).slice(0, FORUM_RAIL_SIZE);

  const refs = new Map<number, ForumRailGroupRef>();
  for (const group of knownGroups) refs.set(group.id, group);

  const missing = [...new Set([...latest, ...trending].map((topic) => topic.groupId))]
    .filter((id) => id > 0 && !refs.has(id))
    .slice(0, MAX_REF_LOOKUPS);
  const looked = await Promise.all(missing.map((id) => getDoubtForumRef(id)));
  for (const ref of looked) if (ref) refs.set(ref.id, ref);

  const toItems = (topics: ForumTopicViewModel[]): ForumRailItem[] =>
    topics.flatMap((topic) => {
      const group = refs.get(topic.groupId);
      return group ? [{ topic, groupName: group.name, groupSlug: group.slug }] : [];
    });

  return { latest: toItems(latest), trending: toItems(trending) };
}
