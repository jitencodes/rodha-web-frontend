import { NextResponse } from "next/server";

import {
  registerStudentFcmToken,
  unregisterStudentFcmToken,
} from "@/lib/api/modules/student/fcm/service";
import { getAccessToken } from "@/lib/auth/server-session";
import { bffErrorResponse, bffUnauthorized } from "@/lib/http/bff-response";

export const runtime = "nodejs";

function readToken(body: unknown): string {
  if (!body || typeof body !== "object") return "";
  const token = (body as { token?: unknown }).token;
  return typeof token === "string" ? token.trim() : "";
}

function readPlatform(body: unknown): "web" | "ios" | "android" {
  if (!body || typeof body !== "object") return "web";
  const platform = (body as { platform?: unknown }).platform;
  if (platform === "ios" || platform === "android" || platform === "web") {
    return platform;
  }
  return "web";
}

/**
 * Register the logged-in user's web FCM token
 * (`POST api/notifications/fcm/register`).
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

  const token = readToken(body);
  if (token.length < 10 || token.length > 250) {
    return NextResponse.json(
      { ok: false, error: "FCM token must be between 10 and 250 characters." },
      { status: 400 }
    );
  }

  try {
    const result = await registerStudentFcmToken(accessToken, {
      token,
      platform: readPlatform(body),
    });
    return NextResponse.json({
      ok: true,
      pending: "pending" in result ? result.pending : false,
    });
  } catch (error) {
    return bffErrorResponse(error, "Unable to register push token.");
  }
}

/**
 * Unregister the browser FCM token (`POST api/notifications/fcm/unregister`).
 * Prefer calling this on logout.
 */
export async function DELETE(request: Request) {
  const accessToken = await getAccessToken();
  if (!accessToken) return bffUnauthorized();

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    // optional body — fall through
  }

  const token = readToken(body);
  if (token.length < 10 || token.length > 250) {
    return NextResponse.json(
      { ok: false, error: "FCM token must be between 10 and 250 characters." },
      { status: 400 }
    );
  }

  try {
    const result = await unregisterStudentFcmToken(accessToken, token);
    return NextResponse.json({
      ok: true,
      pending: "pending" in result ? result.pending : false,
    });
  } catch (error) {
    return bffErrorResponse(error, "Unable to unregister push token.");
  }
}
