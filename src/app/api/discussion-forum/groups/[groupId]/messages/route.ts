import { NextResponse } from "next/server";

import { getGroupMessages } from "@/lib/api/modules/groups/service";
import { toForumPreviewAnswers } from "@/lib/api/modules/groups/ui";
import { getAccessToken } from "@/lib/auth/server-session";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ groupId: string }>;
};

const MAX_LIMIT = 50;

/**
 * GET → `api/app/groups/messages?group_id&sort_order=desc&page` for a study
 * group or channel. Page 1 is the newest page; the chat loads older pages
 * when the reader scrolls up.
 */
export async function GET(request: Request, context: RouteContext) {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return NextResponse.json(
      { ok: false, error: "Log in to read messages." },
      { status: 401 }
    );
  }

  const { groupId: raw } = await context.params;
  const groupId = Number.parseInt(raw, 10);
  if (!Number.isFinite(groupId) || groupId <= 0) {
    return NextResponse.json({ ok: false, error: "Invalid group." }, { status: 400 });
  }

  const url = new URL(request.url);
  const page = Math.max(1, Number.parseInt(url.searchParams.get("page") ?? "1", 10) || 1);
  const limit = Math.min(
    MAX_LIMIT,
    Math.max(1, Number.parseInt(url.searchParams.get("limit") ?? "30", 10) || 30)
  );

  const list = await getGroupMessages({
    groupId,
    page,
    limit,
    sortOrder: "desc",
    accessToken,
  });

  if (!list) {
    return NextResponse.json(
      { ok: false, error: "Unable to load messages." },
      { status: 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    data: toForumPreviewAnswers(list.items, 0),
    page: list.page,
    totalPages: list.totalPages,
    total: list.total,
  });
}
