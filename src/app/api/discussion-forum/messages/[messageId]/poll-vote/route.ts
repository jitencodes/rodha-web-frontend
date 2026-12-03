import { NextResponse } from "next/server";

import { voteGroupPoll } from "@/lib/api/modules/groups/service";
import { toForumPreviewAnswer } from "@/lib/api/modules/groups/ui";
import { getAccessToken } from "@/lib/auth/server-session";
import { forumRouteError } from "@/lib/forum/route-errors";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ messageId: string }> };

/**
 * POST `{ option_ids: number[] }` → `api/app/groups/messages/:id/poll-vote`.
 * Sends every option ticked after the tap; `[]` removes the vote.
 */
export async function POST(request: Request, context: RouteContext) {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return NextResponse.json({ ok: false, error: "Log in to vote." }, { status: 401 });
  }

  const messageId = Number.parseInt((await context.params).messageId, 10);
  const body = (await request.json().catch(() => null)) as { option_ids?: unknown } | null;
  const optionIds = Array.isArray(body?.option_ids)
    ? body.option_ids.filter((id): id is number => typeof id === "number" && Number.isInteger(id) && id > 0)
    : null;
  if (!Number.isFinite(messageId) || messageId <= 0 || !optionIds) {
    return NextResponse.json({ ok: false, error: "Invalid vote." }, { status: 400 });
  }

  try {
    const message = await voteGroupPoll(accessToken, messageId, optionIds);
    return NextResponse.json({ ok: true, data: message ? toForumPreviewAnswer(message, 0) : null });
  } catch (error) {
    return forumRouteError(error, "Unable to save your vote.");
  }
}
