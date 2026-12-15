import { NextResponse } from "next/server";

import { mapEventResponse } from "@/lib/api/modules/groups/mapper";
import { respondToGroupEvent } from "@/lib/api/modules/groups/service";
import { toForumPreviewAnswer } from "@/lib/api/modules/groups/ui";
import { getAccessToken } from "@/lib/auth/server-session";
import { forumRouteError } from "@/lib/forum/route-errors";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ messageId: string }> };

/**
 * POST `{ response: "going" | "maybe" | "not_going" | null }`
 * → `api/app/groups/messages/:id/event-response` (`null` clears the answer).
 */
export async function POST(request: Request, context: RouteContext) {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return NextResponse.json({ ok: false, error: "Log in to respond." }, { status: 401 });
  }

  const messageId = Number.parseInt((await context.params).messageId, 10);
  const body = (await request.json().catch(() => null)) as { response?: unknown } | null;
  const raw = body?.response;
  const response = raw === null ? null : typeof raw === "string" ? mapEventResponse(raw) : undefined;
  if (!Number.isFinite(messageId) || messageId <= 0 || response === undefined || (raw !== null && response === null)) {
    return NextResponse.json({ ok: false, error: "Invalid response." }, { status: 400 });
  }

  try {
    const message = await respondToGroupEvent(accessToken, messageId, response);
    return NextResponse.json({ ok: true, data: message ? toForumPreviewAnswer(message, 0) : null });
  } catch (error) {
    return forumRouteError(error, "Unable to save your response.");
  }
}
