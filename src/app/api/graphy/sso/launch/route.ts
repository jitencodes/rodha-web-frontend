import { NextResponse } from "next/server";

import { launchGraphySso } from "@/lib/api/modules/student/profile/service";
import { ApiError } from "@/lib/api/types";
import { resolveWebsiteCategoryId } from "@/lib/api/website-category";
import { getPreferredWebsiteCategoryId } from "@/lib/api/website-category-preference.server";
import { getAccessToken } from "@/lib/auth/server-session";

export const runtime = "nodejs";

/**
 * Preferred Graphy multi-account open.
 * Body: `{ websiteCategoryId?, landingPath? }` → upstream `POST api/graphy/sso/launch`.
 * Returns category-correct `graphy.ssoUrl` (do not rebuild from static hosts).
 */
export async function POST(request: Request) {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return NextResponse.json(
      { ok: false, error: "Not authenticated" },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    const fromBody = body?.websiteCategoryId ?? body?.website_category_id;
    const websiteCategoryId =
      fromBody != null && String(fromBody).trim() !== ""
        ? resolveWebsiteCategoryId(fromBody)
        : await getPreferredWebsiteCategoryId();

    const landingPath =
      typeof body?.landingPath === "string"
        ? body.landingPath
        : typeof body?.landing_path === "string"
          ? body.landing_path
          : "/";

    const graphy = await launchGraphySso(accessToken, {
      websiteCategoryId,
      landingPath,
    });

    if (!graphy?.ssoUrl) {
      return NextResponse.json(
        { ok: false, error: "Graphy SSO launch unavailable" },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true, graphy });
  } catch (error) {
    const message =
      error instanceof ApiError ? error.message : "Unable to open Graphy";
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}
