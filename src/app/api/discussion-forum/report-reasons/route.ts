import { NextResponse } from "next/server";

import { getReportReasons } from "@/lib/api/modules/groups/service";
import { getAccessToken } from "@/lib/auth/server-session";

export const runtime = "nodejs";

/** GET → `api/app/report-reasons` (options for the report dialog). */
export async function GET() {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return NextResponse.json({ ok: false, error: "Log in to report." }, { status: 401 });
  }
  const reasons = await getReportReasons(accessToken);
  if (!reasons) {
    return NextResponse.json({ ok: false, error: "Couldn't load report reasons." }, { status: 502 });
  }
  return NextResponse.json({ ok: true, data: reasons });
}
