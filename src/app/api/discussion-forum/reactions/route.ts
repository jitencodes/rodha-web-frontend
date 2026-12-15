import { NextResponse } from "next/server";

import { getGroupReactions } from "@/lib/api/modules/groups/service";
import { getAccessToken } from "@/lib/auth/server-session";
import { forumRouteError } from "@/lib/forum/route-errors";

export const runtime = "nodejs";

/** GET → `api/app/group-reactions` (active reaction picker). */
export async function GET() {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return NextResponse.json(
      { ok: false, error: "Log in to react." },
      { status: 401 }
    );
  }

  try {
    const items = await getGroupReactions(accessToken);
    if (!items) {
      return NextResponse.json(
        { ok: false, error: "Couldn't load reactions." },
        { status: 502 }
      );
    }
    return NextResponse.json({ ok: true, data: items });
  } catch (error) {
    return forumRouteError(error, "Unable to load reactions");
  }
}
