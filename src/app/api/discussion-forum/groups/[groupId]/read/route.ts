import { NextResponse } from "next/server";

import { markGroupRead } from "@/lib/api/modules/groups/service";
import { getAccessToken } from "@/lib/auth/server-session";
import { forumRouteError } from "@/lib/forum/route-errors";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ groupId: string }>;
};

/** POST → `api/app/groups/:groupId/read` (member `lastReadAt`). */
export async function POST(_request: Request, context: RouteContext) {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return NextResponse.json({ ok: false, error: "Not logged in." }, { status: 401 });
  }

  const { groupId: raw } = await context.params;
  const groupId = Number.parseInt(raw, 10);
  if (!Number.isFinite(groupId) || groupId <= 0) {
    return NextResponse.json({ ok: false, error: "Invalid group." }, { status: 400 });
  }

  try {
    await markGroupRead(groupId, accessToken);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return forumRouteError(error, "Unable to mark the group as read");
  }
}
