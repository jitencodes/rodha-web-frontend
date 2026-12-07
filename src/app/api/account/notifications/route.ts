import { NextResponse } from "next/server";

import { getStudentNotifications } from "@/lib/api/modules/notifications/service";
import { getAccessToken } from "@/lib/auth/server-session";
import { bffErrorResponse, bffUnauthorized } from "@/lib/http/bff-response";

export const runtime = "nodejs";

/**
 * Student notification list (`GET api/notifications/student/list`).
 * Opening this list marks returned items as seen on the backend.
 */
export async function GET(request: Request) {
  const accessToken = await getAccessToken();
  if (!accessToken) return bffUnauthorized();

  const { searchParams } = new URL(request.url);
  const page = Number.parseInt(searchParams.get("page") || "1", 10);
  const limit = Number.parseInt(searchParams.get("limit") || "20", 10);

  try {
    const data = await getStudentNotifications(accessToken, {
      page: Number.isFinite(page) && page > 0 ? page : 1,
      limit: Number.isFinite(limit) && limit > 0 ? limit : 20,
    });
    return NextResponse.json({ ok: true, ...data });
  } catch (error) {
    return bffErrorResponse(error, "Unable to load notifications.");
  }
}
