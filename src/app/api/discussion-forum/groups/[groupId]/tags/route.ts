import { NextResponse } from "next/server";

import { getForumTags } from "@/lib/api/modules/groups/service";
import { getAccessToken } from "@/lib/auth/server-session";

export const runtime = "nodejs";

/** GET → `api/app/groups/:groupRef/tags` (tag picker on the Create Topic form). */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ groupId: string }> }
) {
  const { groupId } = await params;
  const id = Number.parseInt(groupId, 10);
  if (!Number.isFinite(id) || id <= 0) {
    return NextResponse.json({ ok: false, error: "Invalid group." }, { status: 400 });
  }

  const accessToken = await getAccessToken();
  const tags = await getForumTags(id, accessToken ?? undefined);
  return NextResponse.json({ ok: true, data: tags });
}
