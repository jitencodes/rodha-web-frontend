import { NextResponse } from "next/server";

import { registerStudentFcmToken } from "@/lib/api/modules/student/fcm/service";
import { getAccessToken } from "@/lib/auth/server-session";
import { bffErrorResponse, bffUnauthorized } from "@/lib/http/bff-response";

export const runtime = "nodejs";

/**
 * Upsert the logged-in student's web FCM token.
 * Backend route is pending — when upstream is 404/501 we return
 * `{ ok: true, pending: true }` so the client can keep the local token.
 */
export async function POST(request: Request) {
  const accessToken = await getAccessToken();
  if (!accessToken) return bffUnauthorized();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const token =
    typeof body === "object" &&
    body !== null &&
    "token" in body &&
    typeof (body as { token: unknown }).token === "string"
      ? (body as { token: string }).token.trim()
      : "";

  if (!token) {
    return NextResponse.json(
      { ok: false, error: "FCM token is required." },
      { status: 400 }
    );
  }

  try {
    const result = await registerStudentFcmToken(accessToken, {
      token,
      platform: "web",
    });
    return NextResponse.json({
      ok: true,
      pending: "pending" in result ? result.pending : false,
    });
  } catch (error) {
    return bffErrorResponse(error, "Unable to register push token.");
  }
}
