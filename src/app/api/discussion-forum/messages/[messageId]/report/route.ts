import { NextResponse } from "next/server";

import { reportGroupMessage } from "@/lib/api/modules/groups/service";
import { getAccessToken } from "@/lib/auth/server-session";
import { forumRouteError } from "@/lib/forum/route-errors";

export const runtime = "nodejs";

const MAX_REMARK = 500;

type RouteContext = { params: Promise<{ messageId: string }> };

/** POST `{ report_reason_id, remark? }` → `api/app/groups/messages/:id/report`. */
export async function POST(request: Request, context: RouteContext) {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return NextResponse.json({ ok: false, error: "Log in to report." }, { status: 401 });
  }

  const messageId = Number.parseInt((await context.params).messageId, 10);
  const body = (await request.json().catch(() => null)) as
    | { report_reason_id?: unknown; remark?: unknown }
    | null;
  const reasonId = typeof body?.report_reason_id === "number" ? body.report_reason_id : Number.NaN;
  const remark = typeof body?.remark === "string" ? body.remark.trim() : "";
  if (!Number.isFinite(messageId) || messageId <= 0 || !Number.isInteger(reasonId) || reasonId <= 0) {
    return NextResponse.json({ ok: false, error: "Pick a reason for the report." }, { status: 400 });
  }
  if (remark.length > MAX_REMARK) {
    return NextResponse.json(
      { ok: false, error: `Keep the details under ${MAX_REMARK} characters.` },
      { status: 400 }
    );
  }

  try {
    await reportGroupMessage(accessToken, messageId, reasonId, remark);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return forumRouteError(error, "Unable to send the report.");
  }
}
