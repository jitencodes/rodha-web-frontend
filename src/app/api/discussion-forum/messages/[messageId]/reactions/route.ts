import { NextResponse } from "next/server";

import {
  reactToGroupMessage,
  removeGroupMessageReaction,
} from "@/lib/api/modules/groups/service";
import { toForumPreviewAnswer } from "@/lib/api/modules/groups/ui";
import type { ForumMessageViewModel } from "@/lib/api/modules/groups/types";
import { getAccessToken } from "@/lib/auth/server-session";
import { revalidateForumTopicPaths } from "@/lib/forum/revalidate";
import { forumRouteError } from "@/lib/forum/route-errors";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ messageId: string }>;
};

type ReactionMeta = {
  topicSlug: string;
  forumSlug: string;
  topicId: number;
  groupId: number | string | null;
};

function parseMessageId(raw: string): number | null {
  const messageId = Number.parseInt(raw, 10);
  return Number.isFinite(messageId) && messageId > 0 ? messageId : null;
}

function asPositiveInt(value: unknown): number {
  const raw =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number.parseInt(value, 10)
        : NaN;
  return Number.isFinite(raw) && raw > 0 ? raw : 0;
}

function parseReactionTypeId(value: unknown): number | null {
  const id = asPositiveInt(value);
  return id > 0 ? id : null;
}

function parseGroupId(body: Record<string, unknown> | null): number | string | null {
  const raw = body?.group_id ?? body?.groupId ?? body?.group_slug ?? body?.groupSlug;
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) return raw;
  if (typeof raw === "string" && raw.trim()) return raw.trim();
  return null;
}

function parseMeta(body: Record<string, unknown> | null): ReactionMeta {
  const topicSlug =
    typeof body?.topic_slug === "string" ? body.topic_slug.trim() : "";
  const forumSlug =
    typeof body?.forum_slug === "string" ? body.forum_slug.trim() : topicSlug;
  return {
    topicSlug,
    forumSlug,
    topicId: asPositiveInt(body?.topic_id),
    groupId: parseGroupId(body),
  };
}

function reactionPayload(message: ForumMessageViewModel, meta: ReactionMeta) {
  return toForumPreviewAnswer(message, meta.topicId);
}

function errorResponse(error: unknown, fallback: string) {
  return forumRouteError(error, fallback);
}

/**
 * Add / switch / remove (toggle) reaction.
 * Body `{ reaction_type_id, group_id, topic_id?, topic_slug?, forum_slug? }`.
 */
export async function POST(request: Request, context: RouteContext) {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return NextResponse.json(
      { ok: false, error: "Log in to react." },
      { status: 401 }
    );
  }

  const { messageId: messageIdRaw } = await context.params;
  const messageId = parseMessageId(messageIdRaw);
  if (!messageId) {
    return NextResponse.json(
      { ok: false, error: "Invalid message id." },
      { status: 400 }
    );
  }

  try {
    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    const reactionTypeId = parseReactionTypeId(
      body?.reaction_type_id ?? body?.reactionTypeId
    );
    if (!reactionTypeId) {
      return NextResponse.json(
        { ok: false, error: "reaction_type_id is required." },
        { status: 400 }
      );
    }

    const meta = parseMeta(body);
    if (meta.groupId == null) {
      return NextResponse.json(
        { ok: false, error: "group_id is required." },
        { status: 400 }
      );
    }

    const result = await reactToGroupMessage(
      accessToken,
      {
        messageId,
        reactionTypeId,
        groupId: meta.groupId,
      },
      Boolean(meta.topicSlug)
    );

    if (!result.message) {
      return NextResponse.json(
        { ok: false, error: "Reaction updated but response was empty." },
        { status: 502 }
      );
    }

    if (meta.forumSlug && meta.topicSlug) {
      revalidateForumTopicPaths(meta.forumSlug, meta.topicSlug);
    }

    return NextResponse.json({
      ok: true,
      action: result.action,
      data: reactionPayload(result.message, meta),
    });
  } catch (error) {
    return errorResponse(error, "Unable to update reaction");
  }
}

/**
 * Remove the current user's reaction.
 * Body `{ group_id, topic_id?, topic_slug?, forum_slug? }`.
 */
export async function DELETE(request: Request, context: RouteContext) {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return NextResponse.json(
      { ok: false, error: "Log in to remove a reaction." },
      { status: 401 }
    );
  }

  const { messageId: messageIdRaw } = await context.params;
  const messageId = parseMessageId(messageIdRaw);
  if (!messageId) {
    return NextResponse.json(
      { ok: false, error: "Invalid message id." },
      { status: 400 }
    );
  }

  try {
    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    const meta = parseMeta(body);
    if (meta.groupId == null) {
      return NextResponse.json(
        { ok: false, error: "group_id is required." },
        { status: 400 }
      );
    }

    const result = await removeGroupMessageReaction(
      accessToken,
      messageId,
      meta.groupId,
      Boolean(meta.topicSlug)
    );

    if (meta.forumSlug && meta.topicSlug) {
      revalidateForumTopicPaths(meta.forumSlug, meta.topicSlug);
    }

    return NextResponse.json({
      ok: true,
      action: result.action || "removed",
      data: result.message ? reactionPayload(result.message, meta) : null,
    });
  } catch (error) {
    return errorResponse(error, "Unable to remove reaction");
  }
}
