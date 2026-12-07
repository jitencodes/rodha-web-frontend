import { NextResponse } from "next/server";

import {
  getGroupTopicMessages,
  postGroupMessage,
} from "@/lib/api/modules/groups/service";
import {
  toForumPreviewAnswer,
  toForumPreviewAnswers,
} from "@/lib/api/modules/groups/ui";
import { getAccessToken } from "@/lib/auth/server-session";
import {
  FORUM_MAX_ATTACHMENTS,
  validateForumAttachment,
} from "@/lib/forum/attachments";
import { revalidateForumTopicPaths } from "@/lib/forum/revalidate";
import { forumRouteError } from "@/lib/forum/route-errors";

export const runtime = "nodejs";

function asPositiveInt(value: FormDataEntryValue | null): number | null {
  if (typeof value !== "string") return null;
  const parsed = Number.parseInt(value.trim(), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function asTrimmedString(value: FormDataEntryValue | null): string {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * GET → `api/app/groups/messages` direct replies of one forum message
 * (`parent_message_id`). Used by the topic thread "Show replies" control.
 * Optional auth so `myReactionTypeId` is filled for logged-in viewers.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const groupId = asPositiveInt(url.searchParams.get("group_id"));
  const groupSlug = asTrimmedString(url.searchParams.get("group_slug"));
  const topicSlug = asTrimmedString(url.searchParams.get("topic_slug"));
  const parentMessageId = asPositiveInt(
    url.searchParams.get("parent_message_id")
  );
  const topicId = asPositiveInt(url.searchParams.get("topic_id"));

  if (!groupId || !groupSlug || !topicSlug || !parentMessageId) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "group_id, group_slug, topic_slug and parent_message_id are required.",
      },
      { status: 400 }
    );
  }

  const accessToken = await getAccessToken();
  const list = await getGroupTopicMessages({
    groupId,
    groupSlug,
    topicSlug,
    parentMessageId,
    sortOrder: "asc",
    page: 1,
    limit: 50,
    accessToken: accessToken ?? undefined,
  });

  if (!list) {
    return NextResponse.json(
      { ok: false, error: "Unable to load replies." },
      { status: 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    data: toForumPreviewAnswers(list.items, topicId ?? 0),
  });
}

/**
 * POST multipart → `api/app/groups/messages`.
 * - Forum reply: `group_id` + `topic_slug` (+ optional `parent_message_id`).
 * - Study group message: `group_id` only.
 * Both accept `files`. Type and size are checked here; whether the group
 * allows images / videos is enforced by the API (403 → toast message).
 */
export async function POST(request: Request) {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return NextResponse.json(
      { ok: false, error: "Log in to send a message." },
      { status: 401 }
    );
  }

  try {
    const form = await request.formData();
    const groupId = asPositiveInt(form.get("group_id"));
    const topicSlug = asTrimmedString(form.get("topic_slug"));
    const forumSlug = asTrimmedString(form.get("forum_slug"));
    const content = asTrimmedString(form.get("content"));
    const parentMessageId = asPositiveInt(form.get("parent_message_id"));
    const topicId = asPositiveInt(form.get("topic_id"));

    const files = form
      .getAll("files")
      .filter((entry): entry is File => entry instanceof File && entry.size > 0);

    if (!groupId) {
      return NextResponse.json(
        { ok: false, error: "group_id is required." },
        { status: 400 }
      );
    }

    if (!content && files.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Write a message before sending." },
        { status: 400 }
      );
    }

    if (files.length > FORUM_MAX_ATTACHMENTS) {
      return NextResponse.json(
        { ok: false, error: `You can attach up to ${FORUM_MAX_ATTACHMENTS} files.` },
        { status: 400 }
      );
    }

    for (const file of files) {
      // Permissions are the API's call; only type + size are checked here.
      const error = validateForumAttachment(file, {
        canSendImage: true,
        canSendVideo: true,
      });
      if (error) {
        return NextResponse.json({ ok: false, error }, { status: 400 });
      }
    }

    const message = await postGroupMessage(accessToken, {
      groupId,
      topicSlug: topicSlug || null,
      content,
      parentMessageId: topicSlug ? parentMessageId : null,
      files,
    });

    if (forumSlug && topicSlug) {
      revalidateForumTopicPaths(forumSlug, topicSlug);
    }

    return NextResponse.json({
      ok: true,
      data: toForumPreviewAnswer(message, topicId ?? 0),
    });
  } catch (error) {
    return forumRouteError(error, "Unable to send message");
  }
}
