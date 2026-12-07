import { NextResponse } from "next/server";

import { ApiError } from "@/lib/api/types";
import { clearAuthCookie } from "@/lib/auth/session-cookie";

/**
 * Status the forum BFF uses for an API 403 ("You are not allowed to send
 * videos in this group", "You must be a group member", archived group...).
 * `fetchAuthed` treats 401/403 as an expired session and logs the user out,
 * so a permission error must reach the browser as something else.
 */
export const FORUM_FORBIDDEN_STATUS = 422;

/** Error response for `/api/discussion-forum/*` route handlers. */
export function forumRouteError(error: unknown, fallback: string): NextResponse {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      const res = NextResponse.json(
        { ok: false, error: "Session expired" },
        { status: 401 }
      );
      clearAuthCookie(res);
      return res;
    }

    const message = error.message || fallback;
    if (error.status === 403) {
      return NextResponse.json(
        { ok: false, error: message },
        { status: FORUM_FORBIDDEN_STATUS }
      );
    }
    // Pass client errors through (400 / 404 / 409 / 413 / 423 soft-block...).
    const status = error.status >= 400 && error.status < 500 ? error.status : 502;
    return NextResponse.json({ ok: false, error: message }, { status });
  }

  return NextResponse.json(
    { ok: false, error: error instanceof Error ? error.message : fallback },
    { status: 400 }
  );
}
